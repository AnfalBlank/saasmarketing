import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, count, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import {
  contents,
  contentActivity,
  contentComments,
  users,
  type Content,
} from "@/db/schema";
import {
  AddCommentDto,
  BulkActionDto,
  CreateContentDto,
  ContentStatus,
  RescheduleDto,
  UpdateContentDto,
} from "./dto";
import { newId } from "@/common/id";
import { AuthUser } from "@/common/types";
import { BrandsService } from "@/brands/brands.service";

function serialize(c: Content) {
  return {
    ...c,
    hashtags: c.hashtags ? safeArr(c.hashtags) : [],
    scheduledAt: c.scheduledAt ? c.scheduledAt.getTime?.() ?? c.scheduledAt : null,
    publishedAt: c.publishedAt ? c.publishedAt.getTime?.() ?? c.publishedAt : null,
    createdAt: c.createdAt instanceof Date ? c.createdAt.getTime() : c.createdAt,
    updatedAt: c.updatedAt instanceof Date ? c.updatedAt.getTime() : c.updatedAt,
  };
}

function safeArr(s: string): string[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

@Injectable()
export class ContentsService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly brands: BrandsService,
  ) {}

  async list(
    organizationId: string,
    opts: { status?: string; limit?: number } = {},
  ) {
    const filters = [eq(contents.organizationId, organizationId)];
    if (opts.status) filters.push(eq(contents.status, opts.status));
    const rows = await this.db
      .select()
      .from(contents)
      .where(and(...filters))
      .orderBy(desc(contents.updatedAt))
      .limit(opts.limit ?? 100);
    return rows.map(serialize);
  }

  async stats(organizationId: string) {
    const [total, published, approved, byMonth] = await Promise.all([
      this.db
        .select({ c: count() })
        .from(contents)
        .where(eq(contents.organizationId, organizationId)),
      this.db
        .select({ c: count() })
        .from(contents)
        .where(
          and(
            eq(contents.organizationId, organizationId),
            eq(contents.status, "published"),
          ),
        ),
      this.db
        .select({ c: count() })
        .from(contents)
        .where(
          and(
            eq(contents.organizationId, organizationId),
            eq(contents.status, "approved"),
          ),
        ),
      this.db
        .select({ c: count() })
        .from(contents)
        .where(
          and(
            eq(contents.organizationId, organizationId),
            gte(
              contents.createdAt,
              new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            ),
          ),
        ),
    ]);
    return {
      total: Number(total[0]?.c ?? 0),
      published: Number(published[0]?.c ?? 0),
      approved: Number(approved[0]?.c ?? 0),
      thisMonth: Number(byMonth[0]?.c ?? 0),
    };
  }

  async upcoming(organizationId: string, limit = 5) {
    const rows = await this.db
      .select()
      .from(contents)
      .where(
        and(
          eq(contents.organizationId, organizationId),
          isNotNull(contents.scheduledAt),
        ),
      )
      .orderBy(sql`${contents.scheduledAt} ASC`)
      .limit(limit);
    return rows.map(serialize);
  }

  async findOne(organizationId: string, id: string) {
    const rows = await this.db
      .select()
      .from(contents)
      .where(
        and(eq(contents.id, id), eq(contents.organizationId, organizationId)),
      )
      .limit(1);
    if (!rows[0]) throw new NotFoundException("Content tidak ditemukan");
    return serialize(rows[0]);
  }

  async create(user: AuthUser, dto: CreateContentDto) {
    const brand = dto.brandId
      ? await this.brands.findOne(user.organizationId, dto.brandId)
      : await this.brands.getDefault(user.organizationId);

    const id = newId("ctn");
    await this.db.insert(contents).values({
      id,
      organizationId: user.organizationId,
      brandId: brand.id,
      campaignId: dto.campaignId ?? null,
      authorId: user.userId,
      type: dto.type,
      platform: dto.platform ?? null,
      title: dto.title,
      body: dto.body,
      hashtags: dto.hashtags ? JSON.stringify(dto.hashtags) : null,
      status: dto.status ?? "draft",
      scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
    });
    await this.recordActivity({
      contentId: id,
      userId: user.userId,
      type: "created",
      toValue: dto.status ?? "draft",
    });
    return this.findOne(user.organizationId, id);
  }

  async update(
    organizationId: string,
    userId: string,
    id: string,
    dto: UpdateContentDto,
  ) {
    const before = await this.findOne(organizationId, id);
    const update: Record<string, unknown> = { updatedAt: new Date() };
    const changes: string[] = [];

    if (dto.title !== undefined && dto.title !== before.title) {
      update.title = dto.title;
      changes.push("title");
    }
    if (dto.body !== undefined && dto.body !== before.body) {
      update.body = dto.body;
      changes.push("body");
    }
    if (dto.hashtags !== undefined) {
      update.hashtags = JSON.stringify(dto.hashtags);
      changes.push("hashtags");
    }
    if (dto.platform !== undefined && dto.platform !== before.platform) {
      update.platform = dto.platform;
      changes.push("platform");
    }
    if (dto.status !== undefined && dto.status !== before.status) {
      update.status = dto.status;
    }
    if (dto.scheduledAt !== undefined) {
      update.scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : null;
      changes.push("schedule");
    }

    await this.db.update(contents).set(update).where(eq(contents.id, id));

    if (changes.length) {
      await this.recordActivity({
        contentId: id,
        userId,
        type: "edited",
        note: `Updated: ${changes.join(", ")}`,
      });
    }

    return this.findOne(organizationId, id);
  }

  async transition(
    organizationId: string,
    userId: string,
    id: string,
    status: ContentStatus,
    note?: string,
  ) {
    const before = await this.findOne(organizationId, id);
    if (before.status === status) return before;
    const update: Record<string, unknown> = {
      status,
      updatedAt: new Date(),
    };
    if (status === "published") update.publishedAt = new Date();
    await this.db.update(contents).set(update).where(eq(contents.id, id));

    await this.recordActivity({
      contentId: id,
      userId,
      type: "status_changed",
      fromValue: before.status,
      toValue: status,
      note,
    });

    return this.findOne(organizationId, id);
  }

  async reschedule(
    organizationId: string,
    userId: string,
    id: string,
    dto: RescheduleDto,
  ) {
    const before = await this.findOne(organizationId, id);
    await this.db
      .update(contents)
      .set({
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
        updatedAt: new Date(),
      })
      .where(eq(contents.id, id));
    await this.recordActivity({
      contentId: id,
      userId,
      type: "scheduled",
      fromValue: before.scheduledAt
        ? new Date(before.scheduledAt).toISOString()
        : null,
      toValue: dto.scheduledAt ? new Date(dto.scheduledAt).toISOString() : null,
    });
    return this.findOne(organizationId, id);
  }

  async bulk(
    organizationId: string,
    userId: string,
    dto: BulkActionDto,
  ) {
    if (dto.ids.length === 0) return { ok: true, count: 0 };

    // Validate they all belong to org
    const rows = await this.db
      .select()
      .from(contents)
      .where(
        and(
          eq(contents.organizationId, organizationId),
          inArray(contents.id, dto.ids),
        ),
      );
    const valid = rows.map((r) => r.id);
    if (valid.length === 0) return { ok: true, count: 0 };

    if (dto.action === "delete") {
      await this.db
        .delete(contents)
        .where(
          and(
            eq(contents.organizationId, organizationId),
            inArray(contents.id, valid),
          ),
        );
      return { ok: true, count: valid.length };
    }

    if (dto.action === "transition" && dto.status) {
      const update: Record<string, unknown> = {
        status: dto.status,
        updatedAt: new Date(),
      };
      if (dto.status === "published") update.publishedAt = new Date();
      await this.db
        .update(contents)
        .set(update)
        .where(
          and(
            eq(contents.organizationId, organizationId),
            inArray(contents.id, valid),
          ),
        );
      for (const id of valid) {
        await this.recordActivity({
          contentId: id,
          userId,
          type: "status_changed",
          toValue: dto.status,
          note: "bulk action",
        });
      }
      return { ok: true, count: valid.length };
    }

    return { ok: false, count: 0 };
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    await this.db.delete(contents).where(eq(contents.id, id));
    return { ok: true };
  }

  /* ─────────────────── Comments ─────────────────── */

  async listComments(organizationId: string, contentId: string) {
    await this.findOne(organizationId, contentId);
    const rows = await this.db
      .select({
        id: contentComments.id,
        body: contentComments.body,
        createdAt: contentComments.createdAt,
        authorId: contentComments.authorId,
        authorName: users.fullName,
        authorEmail: users.email,
      })
      .from(contentComments)
      .leftJoin(users, eq(contentComments.authorId, users.id))
      .where(eq(contentComments.contentId, contentId))
      .orderBy(desc(contentComments.createdAt));
    return rows.map((r) => ({
      ...r,
      createdAt:
        r.createdAt instanceof Date ? r.createdAt.getTime() : r.createdAt,
    }));
  }

  async addComment(
    organizationId: string,
    userId: string,
    contentId: string,
    dto: AddCommentDto,
  ) {
    await this.findOne(organizationId, contentId);
    const id = newId("cmt");
    await this.db.insert(contentComments).values({
      id,
      contentId,
      authorId: userId,
      body: dto.body,
    });
    await this.recordActivity({
      contentId,
      userId,
      type: "comment",
      note: dto.body.slice(0, 200),
    });
    const list = await this.listComments(organizationId, contentId);
    return list[0]; // newest first
  }

  async deleteComment(
    organizationId: string,
    userId: string,
    contentId: string,
    commentId: string,
  ) {
    await this.findOne(organizationId, contentId);
    const found = await this.db
      .select()
      .from(contentComments)
      .where(
        and(
          eq(contentComments.id, commentId),
          eq(contentComments.contentId, contentId),
        ),
      )
      .limit(1);
    if (!found[0]) throw new NotFoundException("Comment tidak ditemukan");
    if (found[0].authorId !== userId) {
      throw new NotFoundException("Tidak dapat menghapus komentar orang lain");
    }
    await this.db
      .delete(contentComments)
      .where(eq(contentComments.id, commentId));
    return { ok: true };
  }

  /* ─────────────────── Activity ─────────────────── */

  async listActivity(organizationId: string, contentId: string) {
    await this.findOne(organizationId, contentId);
    const rows = await this.db
      .select({
        id: contentActivity.id,
        type: contentActivity.type,
        fromValue: contentActivity.fromValue,
        toValue: contentActivity.toValue,
        note: contentActivity.note,
        userId: contentActivity.userId,
        userName: users.fullName,
        createdAt: contentActivity.createdAt,
      })
      .from(contentActivity)
      .leftJoin(users, eq(contentActivity.userId, users.id))
      .where(eq(contentActivity.contentId, contentId))
      .orderBy(desc(contentActivity.createdAt));
    return rows.map((r) => ({
      ...r,
      createdAt:
        r.createdAt instanceof Date ? r.createdAt.getTime() : r.createdAt,
    }));
  }

  private async recordActivity(input: {
    contentId: string;
    userId?: string;
    type: string;
    fromValue?: string | null;
    toValue?: string | null;
    note?: string;
  }) {
    try {
      await this.db.insert(contentActivity).values({
        id: newId("act"),
        contentId: input.contentId,
        userId: input.userId ?? null,
        type: input.type,
        fromValue: input.fromValue ?? null,
        toValue: input.toValue ?? null,
        note: input.note ?? null,
      });
    } catch {
      // Activity logging is best-effort; don't fail the parent operation.
    }
  }
}
