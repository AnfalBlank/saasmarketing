import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, desc, eq, inArray, lte } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import {
  contents,
  publishJobs,
  socialAccounts,
  type PublishJob,
} from "@/db/schema";
import { newId } from "@/common/id";
import { SocialAccountsService } from "./social-accounts.service";
import { getPublishProvider } from "./providers/factory";

const MAX_ATTEMPTS = 3;

interface ScheduleInput {
  contentId: string;
  socialAccountId: string;
  scheduledAt: number;
}

function serializeJob(j: PublishJob) {
  return {
    ...j,
    metadata: j.metadata ? safeJson(j.metadata) : null,
    scheduledAt:
      j.scheduledAt instanceof Date
        ? j.scheduledAt.getTime()
        : j.scheduledAt,
    createdAt:
      j.createdAt instanceof Date ? j.createdAt.getTime() : j.createdAt,
    updatedAt:
      j.updatedAt instanceof Date ? j.updatedAt.getTime() : j.updatedAt,
  };
}

function safeJson(s: string | null | undefined) {
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

@Injectable()
export class PublishingService {
  private readonly logger = new Logger(PublishingService.name);
  private workerInterval: NodeJS.Timeout | null = null;

  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly accounts: SocialAccountsService,
  ) {}

  /**
   * Lifecycle: start a simple in-process worker that processes due jobs every
   * 15 seconds. For production you'd replace this with BullMQ/Redis or a
   * dedicated worker process.
   */
  startWorker() {
    if (this.workerInterval) return;
    this.workerInterval = setInterval(() => {
      void this.tick().catch((e) => {
        this.logger.error(`Worker tick failed: ${e instanceof Error ? e.message : e}`);
      });
    }, 15_000);
    this.logger.log("Publish worker started (interval=15s)");
  }

  stopWorker() {
    if (this.workerInterval) {
      clearInterval(this.workerInterval);
      this.workerInterval = null;
    }
  }

  /* ─────────────── HTTP-facing methods ─────────────── */

  async list(organizationId: string, status?: string, limit = 100) {
    const filters = [eq(publishJobs.organizationId, organizationId)];
    if (status) filters.push(eq(publishJobs.status, status));
    const rows = await this.db
      .select()
      .from(publishJobs)
      .where(and(...filters))
      .orderBy(desc(publishJobs.scheduledAt))
      .limit(limit);
    return rows.map(serializeJob);
  }

  async schedule(organizationId: string, dto: ScheduleInput) {
    // Validate ownership
    const c = await this.db
      .select()
      .from(contents)
      .where(
        and(
          eq(contents.id, dto.contentId),
          eq(contents.organizationId, organizationId),
        ),
      )
      .limit(1);
    if (!c[0]) throw new NotFoundException("Content tidak ditemukan");

    const account = await this.accounts.findOne(
      organizationId,
      dto.socialAccountId,
    );

    const id = newId("pub");
    await this.db.insert(publishJobs).values({
      id,
      organizationId,
      contentId: dto.contentId,
      socialAccountId: dto.socialAccountId,
      platform: account.platform,
      scheduledAt: new Date(dto.scheduledAt),
      status: "pending",
    });

    return this.findOne(organizationId, id);
  }

  async findOne(organizationId: string, id: string) {
    const rows = await this.db
      .select()
      .from(publishJobs)
      .where(
        and(
          eq(publishJobs.id, id),
          eq(publishJobs.organizationId, organizationId),
        ),
      )
      .limit(1);
    if (!rows[0]) throw new NotFoundException("Publish job tidak ditemukan");
    return serializeJob(rows[0]);
  }

  async cancel(organizationId: string, id: string) {
    const job = await this.findOne(organizationId, id);
    if (job.status !== "pending") {
      throw new ForbiddenException(
        `Tidak dapat batalkan job berstatus '${job.status}'`,
      );
    }
    await this.db
      .update(publishJobs)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(publishJobs.id, id));
    return this.findOne(organizationId, id);
  }

  async retry(organizationId: string, id: string) {
    const job = await this.findOne(organizationId, id);
    if (job.status !== "failed") {
      throw new ForbiddenException(
        `Tidak dapat retry job berstatus '${job.status}'`,
      );
    }
    await this.db
      .update(publishJobs)
      .set({
        status: "pending",
        attempts: 0,
        lastError: null,
        updatedAt: new Date(),
      })
      .where(eq(publishJobs.id, id));
    return this.findOne(organizationId, id);
  }

  /**
   * Manual run (for testing or admin override): execute a job immediately
   * regardless of scheduled time.
   */
  async runNow(organizationId: string, id: string) {
    const job = await this.findOne(organizationId, id);
    if (job.status === "success") {
      throw new ForbiddenException("Job sudah pernah sukses");
    }
    await this.processJob(job.id);
    return this.findOne(organizationId, id);
  }

  /* ─────────────── Worker tick ─────────────── */

  private async tick() {
    const now = new Date();
    const due = await this.db
      .select()
      .from(publishJobs)
      .where(
        and(
          eq(publishJobs.status, "pending"),
          lte(publishJobs.scheduledAt, now),
        ),
      )
      .orderBy(asc(publishJobs.scheduledAt))
      .limit(10);

    if (due.length === 0) return;
    this.logger.log(`Processing ${due.length} due publish jobs`);
    for (const job of due) {
      await this.processJob(job.id);
    }
  }

  private async processJob(jobId: string) {
    const rows = await this.db
      .select()
      .from(publishJobs)
      .where(eq(publishJobs.id, jobId))
      .limit(1);
    const job = rows[0];
    if (!job) return;

    if (
      job.status !== "pending" &&
      job.status !== "running"
    ) {
      return;
    }

    // Lock to running
    await this.db
      .update(publishJobs)
      .set({
        status: "running",
        attempts: (job.attempts ?? 0) + 1,
        updatedAt: new Date(),
      })
      .where(eq(publishJobs.id, job.id));

    try {
      // Resolve content & account
      const cRows = await this.db
        .select()
        .from(contents)
        .where(eq(contents.id, job.contentId))
        .limit(1);
      const content = cRows[0];
      if (!content) {
        await this.markFailed(job.id, "Content not found", false);
        return;
      }

      if (!job.socialAccountId) {
        await this.markFailed(job.id, "Social account not set", false);
        return;
      }

      const aRows = await this.db
        .select()
        .from(socialAccounts)
        .where(eq(socialAccounts.id, job.socialAccountId))
        .limit(1);
      const account = aRows[0];
      if (!account) {
        await this.markFailed(job.id, "Social account not found", false);
        return;
      }

      const { accessToken } = await this.accounts.resolveToken(
        job.organizationId,
        account.id,
      );

      const provider = getPublishProvider(account.platform);
      const captionBody = extractBodyForPublish(content.body);
      const hashtags = extractHashtags(content.hashtags);

      const result = await provider.publish({
        body: captionBody,
        hashtags,
        accessToken,
        accountId: account.accountId,
      });

      if (result.ok) {
        await this.db
          .update(publishJobs)
          .set({
            status: "success",
            externalId: result.externalId,
            externalUrl: result.externalUrl ?? null,
            updatedAt: new Date(),
          })
          .where(eq(publishJobs.id, job.id));

        // Also flip the content to "published" so it shows up in dashboard
        await this.db
          .update(contents)
          .set({
            status: "published",
            publishedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(contents.id, content.id));

        this.logger.log(
          `Published ${job.id} → ${result.externalUrl ?? result.externalId}`,
        );
      } else {
        const canRetry =
          result.retryable && (job.attempts ?? 0) < MAX_ATTEMPTS - 1;
        await this.markFailed(job.id, result.error, canRetry);
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      await this.markFailed(job.id, message, true);
    }
  }

  private async markFailed(
    jobId: string,
    error: string,
    canRetry: boolean,
  ) {
    await this.db
      .update(publishJobs)
      .set({
        status: canRetry ? "pending" : "failed",
        lastError: error.slice(0, 500),
        updatedAt: new Date(),
      })
      .where(eq(publishJobs.id, jobId));
    this.logger.warn(
      `Job ${jobId} ${canRetry ? "queued for retry" : "failed permanently"}: ${error}`,
    );
  }

  /* ─────────────── Bulk: schedule from approved content list ─────────────── */

  async bulkScheduleApproved(
    organizationId: string,
    socialAccountId: string,
    cadenceMinutes = 60,
    startAtMs?: number,
  ) {
    await this.accounts.findOne(organizationId, socialAccountId);
    const approved = await this.db
      .select()
      .from(contents)
      .where(
        and(
          eq(contents.organizationId, organizationId),
          eq(contents.status, "approved"),
        ),
      )
      .orderBy(asc(contents.createdAt));

    if (approved.length === 0) return { scheduled: 0 };

    let cursor = startAtMs ?? Date.now();
    const ids: string[] = [];
    for (const c of approved) {
      const id = newId("pub");
      ids.push(id);
      await this.db.insert(publishJobs).values({
        id,
        organizationId,
        contentId: c.id,
        socialAccountId,
        platform:
          (
            await this.db
              .select()
              .from(socialAccounts)
              .where(eq(socialAccounts.id, socialAccountId))
              .limit(1)
          )[0]?.platform ?? "mock",
        scheduledAt: new Date(cursor),
        status: "pending",
      });
      cursor += cadenceMinutes * 60_000;
    }
    return { scheduled: ids.length, ids };
  }
}

function extractBodyForPublish(body: string): string {
  if (!body) return "";
  try {
    const parsed = JSON.parse(body);
    if (parsed?.variants?.[0]?.text) return parsed.variants[0].text;
    if (parsed?.metaTitle) {
      return `${parsed.metaTitle}\n\n${parsed.metaDescription ?? ""}`;
    }
  } catch {
    /* fall through */
  }
  return body;
}

function extractHashtags(value: unknown): string[] {
  if (!value) return [];
  if (typeof value !== "string") return [];
  try {
    const v = JSON.parse(value);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
