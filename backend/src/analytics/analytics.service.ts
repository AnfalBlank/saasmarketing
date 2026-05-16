import { Inject, Injectable } from "@nestjs/common";
import { and, avg, count, eq, gte, inArray, sql, sum } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import {
  aiGenerations,
  brands,
  contents,
  contentActivity,
  memories,
} from "@/db/schema";

@Injectable()
export class AnalyticsService {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async overview(organizationId: string) {
    const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const since60 = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);

    const [genTotal, gen30, gen60, contentTotal, content30, byTool, byPlatform] =
      await Promise.all([
        this.db
          .select({ c: count(), tokens: sum(aiGenerations.totalTokens) })
          .from(aiGenerations)
          .where(eq(aiGenerations.organizationId, organizationId)),
        this.db
          .select({ c: count() })
          .from(aiGenerations)
          .where(
            and(
              eq(aiGenerations.organizationId, organizationId),
              gte(aiGenerations.createdAt, since30),
            ),
          ),
        this.db
          .select({ c: count() })
          .from(aiGenerations)
          .where(
            and(
              eq(aiGenerations.organizationId, organizationId),
              gte(aiGenerations.createdAt, since60),
            ),
          ),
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
              gte(contents.createdAt, since30),
            ),
          ),
        this.db
          .select({
            tool: aiGenerations.tool,
            c: count(),
          })
          .from(aiGenerations)
          .where(eq(aiGenerations.organizationId, organizationId))
          .groupBy(aiGenerations.tool),
        this.db
          .select({
            platform: contents.platform,
            c: count(),
          })
          .from(contents)
          .where(eq(contents.organizationId, organizationId))
          .groupBy(contents.platform),
      ]);

    const last30 = Number(gen30[0]?.c ?? 0);
    const prev30 = Number(gen60[0]?.c ?? 0) - last30;
    const delta = prev30 > 0 ? Math.round(((last30 - prev30) / prev30) * 100) : 0;

    return {
      totalGenerations: Number(genTotal[0]?.c ?? 0),
      totalTokens: Number(genTotal[0]?.tokens ?? 0),
      generationsLast30: last30,
      generationsDeltaPct: delta,
      totalContent: Number(contentTotal[0]?.c ?? 0),
      contentLast30: Number(content30[0]?.c ?? 0),
      byTool: byTool.map((r) => ({ tool: r.tool, count: Number(r.c) })),
      byPlatform: byPlatform
        .filter((r) => r.platform)
        .map((r) => ({ platform: r.platform!, count: Number(r.c) })),
    };
  }

  async trend(organizationId: string) {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const dayExpr = sql<string>`strftime('%Y-%m-%d', ${aiGenerations.createdAt} / 1000, 'unixepoch')`;
    const rows = await this.db
      .select({
        day: dayExpr,
        c: count(),
      })
      .from(aiGenerations)
      .where(
        and(
          eq(aiGenerations.organizationId, organizationId),
          gte(aiGenerations.createdAt, since),
        ),
      )
      .groupBy(dayExpr)
      .orderBy(dayExpr);
    return rows.map((r) => ({ day: r.day, count: Number(r.c) }));
  }

  /**
   * Advanced analytics: tool efficiency, status funnel, cost estimate,
   * approval velocity, top hooks, weekly comparison.
   */
  async advanced(organizationId: string) {
    const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // Get brand IDs once for memory queries
    const orgBrands = await this.db
      .select({ id: brands.id })
      .from(brands)
      .where(eq(brands.organizationId, organizationId));
    const brandIds = orgBrands.map((b) => b.id);

    const [toolEff, statusFunnel, modelBreakdown, topHooks, weekly] =
      await Promise.all([
        // Tool efficiency: avg tokens per tool
        this.db
          .select({
            tool: aiGenerations.tool,
            avgTokens: avg(aiGenerations.totalTokens),
            totalTokens: sum(aiGenerations.totalTokens),
            runs: count(),
          })
          .from(aiGenerations)
          .where(
            and(
              eq(aiGenerations.organizationId, organizationId),
              eq(aiGenerations.status, "success"),
            ),
          )
          .groupBy(aiGenerations.tool),

        // Status funnel
        this.db
          .select({
            status: contents.status,
            c: count(),
          })
          .from(contents)
          .where(eq(contents.organizationId, organizationId))
          .groupBy(contents.status),

        // Model breakdown
        this.db
          .select({
            model: aiGenerations.model,
            c: count(),
            tokens: sum(aiGenerations.totalTokens),
          })
          .from(aiGenerations)
          .where(eq(aiGenerations.organizationId, organizationId))
          .groupBy(aiGenerations.model),

        // Top recent hooks
        brandIds.length > 0
          ? this.db
              .select({
                content: memories.content,
                createdAt: memories.createdAt,
              })
              .from(memories)
              .where(
                and(
                  inArray(memories.brandId, brandIds),
                  eq(memories.kind, "hook"),
                ),
              )
              .orderBy(sql`${memories.createdAt} DESC`)
              .limit(5)
          : Promise.resolve([] as Array<{ content: string; createdAt: Date | number }>),

        // Weekly comparison
        this.weeklyComparison(organizationId),
      ]);

    // Approval velocity: avg time from created → approved/published
    const velocity = await this.approvalVelocity(organizationId);

    // Cost estimate (rough): $0.000150 input + $0.000600 output per 1K tokens
    // average ~$0.0003 per 1K tokens combined for cheap tier (gpt-4o-mini, gemini-flash).
    const estimateUsd = modelBreakdown.reduce((acc, m) => {
      const tokens = Number(m.tokens ?? 0);
      const ratePer1K = costRate(m.model);
      return acc + (tokens / 1000) * ratePer1K;
    }, 0);

    return {
      toolEfficiency: toolEff.map((r) => ({
        tool: r.tool,
        avgTokens: Math.round(Number(r.avgTokens ?? 0)),
        totalTokens: Number(r.totalTokens ?? 0),
        runs: Number(r.runs),
      })),
      statusFunnel: statusFunnel.map((r) => ({
        status: r.status,
        count: Number(r.c),
      })),
      modelBreakdown: modelBreakdown.map((r) => ({
        model: r.model,
        count: Number(r.c),
        tokens: Number(r.tokens ?? 0),
      })),
      topHooks: topHooks.map((r) => ({
        text: r.content,
        createdAt:
          r.createdAt instanceof Date ? r.createdAt.getTime() : r.createdAt,
      })),
      weekly,
      velocity,
      costEstimateUsd: Math.round(estimateUsd * 10000) / 10000,
      windowDays: 30,
      since: since30.toISOString(),
    };
  }

  private async weeklyComparison(organizationId: string) {
    const oneWeek = 7 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const thisStart = new Date(now - oneWeek);
    const lastStart = new Date(now - oneWeek * 2);
    const lastEnd = thisStart;

    const [thisGen, lastGen, thisContent, lastContent] = await Promise.all([
      this.db
        .select({ c: count(), tokens: sum(aiGenerations.totalTokens) })
        .from(aiGenerations)
        .where(
          and(
            eq(aiGenerations.organizationId, organizationId),
            gte(aiGenerations.createdAt, thisStart),
          ),
        ),
      this.db
        .select({ c: count(), tokens: sum(aiGenerations.totalTokens) })
        .from(aiGenerations)
        .where(
          and(
            eq(aiGenerations.organizationId, organizationId),
            gte(aiGenerations.createdAt, lastStart),
            sql`${aiGenerations.createdAt} < ${lastEnd}`,
          ),
        ),
      this.db
        .select({ c: count() })
        .from(contents)
        .where(
          and(
            eq(contents.organizationId, organizationId),
            gte(contents.createdAt, thisStart),
          ),
        ),
      this.db
        .select({ c: count() })
        .from(contents)
        .where(
          and(
            eq(contents.organizationId, organizationId),
            gte(contents.createdAt, lastStart),
            sql`${contents.createdAt} < ${lastEnd}`,
          ),
        ),
    ]);

    return {
      thisWeek: {
        generations: Number(thisGen[0]?.c ?? 0),
        tokens: Number(thisGen[0]?.tokens ?? 0),
        content: Number(thisContent[0]?.c ?? 0),
      },
      lastWeek: {
        generations: Number(lastGen[0]?.c ?? 0),
        tokens: Number(lastGen[0]?.tokens ?? 0),
        content: Number(lastContent[0]?.c ?? 0),
      },
    };
  }

  private async approvalVelocity(organizationId: string) {
    // Compute avg minutes from "created" → "approved" or "published" using
    // content_activity table.
    const rows = await this.db
      .select({
        type: contentActivity.type,
        toValue: contentActivity.toValue,
        createdAt: contentActivity.createdAt,
        contentId: contentActivity.contentId,
      })
      .from(contentActivity)
      .innerJoin(
        contents,
        eq(contents.id, contentActivity.contentId),
      )
      .where(eq(contents.organizationId, organizationId));

    type Row = {
      type: string;
      toValue: string | null;
      createdAt: Date | number;
      contentId: string;
    };

    const grouped = new Map<string, Row[]>();
    for (const r of rows as Row[]) {
      const arr = grouped.get(r.contentId) ?? [];
      arr.push(r);
      grouped.set(r.contentId, arr);
    }

    let totalMs = 0;
    let count = 0;
    for (const arr of grouped.values()) {
      const created = arr.find((r) => r.type === "created");
      const reached = arr.find(
        (r) =>
          r.type === "status_changed" &&
          (r.toValue === "approved" || r.toValue === "published"),
      );
      if (created && reached) {
        const a =
          created.createdAt instanceof Date
            ? created.createdAt.getTime()
            : Number(created.createdAt);
        const b =
          reached.createdAt instanceof Date
            ? reached.createdAt.getTime()
            : Number(reached.createdAt);
        if (b > a) {
          totalMs += b - a;
          count += 1;
        }
      }
    }

    if (count === 0) {
      return { sampleSize: 0, avgMinutes: 0 };
    }
    return {
      sampleSize: count,
      avgMinutes: Math.round(totalMs / count / 60_000),
    };
  }
}

/**
 * Combined input+output USD per 1K tokens (rough average for the cheap tier).
 * Adjust as providers update pricing.
 */
function costRate(model: string): number {
  const m = model.toLowerCase();
  if (m.includes("mock")) return 0;
  if (m.includes("gemini")) return 0.0001; // very cheap
  if (m.includes("groq") || m.includes("llama")) return 0.0001;
  if (m.includes("gpt-4o-mini")) return 0.0003;
  if (m.includes("gpt-4o")) return 0.005;
  if (m.includes("gpt-4")) return 0.015;
  if (m.includes("glm-5") || m.includes("glm-4.6")) return 0.0006;
  if (m.includes("glm")) return 0.0003;
  if (m.includes("deepseek")) return 0.00014;
  return 0.0003;
}
