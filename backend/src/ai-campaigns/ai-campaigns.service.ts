import { Inject, Injectable, Logger } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { aiCampaigns, contents, type AiCampaign } from "@/db/schema";
import { newId } from "@/common/id";
import { AuthUser } from "@/common/types";
import { BrandsService } from "@/brands/brands.service";
import { AiService } from "@/ai/ai.service";
import { CreateCampaignDto } from "./dto";

interface ScheduleItem {
  day: number;
  type: string;
  title: string;
  hook?: string;
  contentId?: string;
  status?: "draft" | "approved";
}

export type CampaignScheduleItem = ScheduleItem;

function serialize(c: AiCampaign) {
  return {
    ...c,
    pillars: c.pillars ? safeJson<string[]>(c.pillars) : [],
    schedule: c.schedule ? safeJson<ScheduleItem[]>(c.schedule) : [],
    generatedContentIds: c.generatedContentIds
      ? safeJson<string[]>(c.generatedContentIds)
      : [],
    startDate:
      c.startDate instanceof Date ? c.startDate.getTime() : c.startDate,
    createdAt:
      c.createdAt instanceof Date ? c.createdAt.getTime() : c.createdAt,
  };
}

function safeJson<T>(s: string): T | null {
  try {
    return JSON.parse(s) as T;
  } catch {
    return null;
  }
}

@Injectable()
export class AiCampaignsService {
  private readonly logger = new Logger(AiCampaignsService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly brands: BrandsService,
    private readonly ai: AiService,
  ) {}

  async list(organizationId: string) {
    const rows = await this.db
      .select()
      .from(aiCampaigns)
      .where(eq(aiCampaigns.organizationId, organizationId))
      .orderBy(desc(aiCampaigns.createdAt));
    return rows.map(serialize);
  }

  async findOne(organizationId: string, id: string) {
    const rows = await this.db
      .select()
      .from(aiCampaigns)
      .where(
        and(
          eq(aiCampaigns.id, id),
          eq(aiCampaigns.organizationId, organizationId),
        ),
      )
      .limit(1);
    if (!rows[0]) return null;
    return serialize(rows[0]);
  }

  /**
   * Autonomous campaign run:
   *  1. Strategist AI → generate ideas (durationDays items)
   *  2. For each idea (max N) → Copywriter AI generate caption → save as draft
   *  3. Persist campaign with full schedule + generated content ids
   */
  async run(user: AuthUser, dto: CreateCampaignDto) {
    const brand = dto.brandId
      ? await this.brands.findOne(user.organizationId, dto.brandId)
      : await this.brands.getDefault(user.organizationId);

    const id = newId("aic");
    const startedAt = Date.now();
    const startDate = dto.startDate ? new Date(dto.startDate) : new Date();
    const days = Math.min(Math.max(dto.durationDays ?? 14, 1), 30);
    // Cap content generation to avoid runaway token spend
    const contentToCreate = Math.min(days, dto.maxContent ?? 5);

    // Insert pending row first so we can update progress
    await this.db.insert(aiCampaigns).values({
      id,
      organizationId: user.organizationId,
      brandId: brand.id,
      triggeredBy: user.userId,
      goal: dto.goal,
      audience: dto.audience ?? null,
      durationDays: days,
      startDate,
      status: "running",
    });

    try {
      // Step 1: ideas from strategist
      const ideasRes = await this.ai.generate(user, {
        tool: "ideas",
        topic: `Goal: ${dto.goal}. ${dto.audience ? `Audience: ${dto.audience}.` : ""} Generate ${days} content ideas.`,
        count: String(days),
        format: "Mixed",
        goal: dto.goal,
      });
      const ideasData = ideasRes.data as Record<string, unknown>;
      const rawIdeas = Array.isArray(ideasData.ideas)
        ? (ideasData.ideas as Array<Record<string, unknown>>)
        : [];

      const pillars = derivePillars(rawIdeas);
      const schedule: ScheduleItem[] = rawIdeas.slice(0, days).map((it, i) => ({
        day: typeof it.day === "number" ? (it.day as number) : i + 1,
        type: typeof it.type === "string" ? (it.type as string) : "Reels",
        title: typeof it.title === "string" ? (it.title as string) : `Day ${i + 1}`,
        hook: typeof it.hook === "string" ? (it.hook as string) : undefined,
      }));

      // Step 2: generate captions for first N items + save as drafts
      const generatedIds: string[] = [];
      for (let i = 0; i < Math.min(schedule.length, contentToCreate); i++) {
        const item = schedule[i];
        try {
          const captionRes = await this.ai.generate(user, {
            tool: "caption",
            topic: `${item.title}. Hook: ${item.hook ?? ""}`,
            platform: "instagram",
            goal: dto.goal,
          });
          const variants =
            ((captionRes.data as Record<string, unknown>).variants as Array<
              Record<string, unknown>
            >) ?? [];
          const text = (variants[0]?.text as string) ?? item.title;

          const contentId = newId("ctn");
          const dayDate = new Date(startDate);
          dayDate.setDate(dayDate.getDate() + i);
          await this.db.insert(contents).values({
            id: contentId,
            organizationId: user.organizationId,
            brandId: brand.id,
            authorId: user.userId,
            type: "caption",
            platform: "instagram",
            title: item.title.slice(0, 200),
            body: text,
            status: "draft",
            scheduledAt: dayDate,
          });
          generatedIds.push(contentId);
          item.contentId = contentId;
          item.status = "draft";
        } catch (e) {
          this.logger.warn(
            `Campaign ${id} caption ${i + 1} failed: ${e instanceof Error ? e.message : e}`,
          );
        }
      }

      await this.db
        .update(aiCampaigns)
        .set({
          status: "success",
          pillars: JSON.stringify(pillars),
          schedule: JSON.stringify(schedule),
          generatedContentIds: JSON.stringify(generatedIds),
          durationMs: Date.now() - startedAt,
        })
        .where(eq(aiCampaigns.id, id));

      return await this.findOne(user.organizationId, id);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      await this.db
        .update(aiCampaigns)
        .set({
          status: "failed",
          error: message.slice(0, 500),
          durationMs: Date.now() - startedAt,
        })
        .where(eq(aiCampaigns.id, id));
      this.logger.error(`Campaign ${id} failed: ${message}`);
      return await this.findOne(user.organizationId, id);
    }
  }

  async remove(organizationId: string, id: string) {
    await this.db
      .delete(aiCampaigns)
      .where(
        and(
          eq(aiCampaigns.id, id),
          eq(aiCampaigns.organizationId, organizationId),
        ),
      );
    return { ok: true };
  }
}

function derivePillars(ideas: Array<Record<string, unknown>>): string[] {
  // Simple frequency-based pillar extraction from idea types
  const counts = new Map<string, number>();
  for (const it of ideas) {
    const t = typeof it.type === "string" ? (it.type as string) : "Mixed";
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([t]) => t);
}
