import { Inject, Injectable } from "@nestjs/common";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { memories } from "@/db/schema";
import { newId } from "@/common/id";

interface RememberInput {
  brandId: string;
  caption?: string;
  cta?: string;
  hook?: string;
  source?: string; // contentId / generationId
  tool?: string;
}

@Injectable()
export class MemoryService {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  /**
   * Persist relevant snippets from a generation/content into the memory store
   * so the consistency engine can warn against repetition later.
   */
  async remember(input: RememberInput) {
    const rows: { id: string; kind: string; content: string }[] = [];

    if (input.hook?.trim()) {
      rows.push({
        id: newId("mem"),
        kind: "hook",
        content: input.hook.trim().slice(0, 280),
      });
    }
    if (input.cta?.trim()) {
      rows.push({
        id: newId("mem"),
        kind: "cta",
        content: input.cta.trim().slice(0, 280),
      });
    }
    if (input.caption?.trim()) {
      rows.push({
        id: newId("mem"),
        kind: "caption",
        content: input.caption.trim().slice(0, 600),
      });
    }
    if (rows.length === 0) return [];

    const metadata = JSON.stringify({
      source: input.source,
      tool: input.tool,
    });

    await this.db.insert(memories).values(
      rows.map((r) => ({
        id: r.id,
        brandId: input.brandId,
        kind: r.kind,
        content: r.content,
        metadata,
      })),
    );

    return rows;
  }

  /**
   * Pull the most recent memory items for a brand to feed into the next
   * generation prompt. Tools get the most relevant slice.
   */
  async recentForPrompt(brandId: string, limit = 8) {
    const rows = await this.db
      .select()
      .from(memories)
      .where(eq(memories.brandId, brandId))
      .orderBy(desc(memories.createdAt))
      .limit(limit);

    const hooks = rows.filter((r) => r.kind === "hook").map((r) => r.content);
    const ctas = rows.filter((r) => r.kind === "cta").map((r) => r.content);
    const captions = rows
      .filter((r) => r.kind === "caption")
      .map((r) => r.content);

    return { hooks, ctas, captions };
  }

  /**
   * Brand Health derived metrics.
   *  - hookDiversity   = distinct(hook) / total(hook)
   *  - ctaVariety      = distinct(cta)  / total(cta)
   *  - toneConsistency = simple proxy: ratio of forbidden-word-free captions
   */
  async healthScore(brand: { id: string; forbiddenWords?: string[] | string | null }) {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const rows = await this.db
      .select()
      .from(memories)
      .where(
        and(
          eq(memories.brandId, brand.id),
          gte(memories.createdAt, since),
        ),
      );

    const hooks = rows.filter((r) => r.kind === "hook");
    const ctas = rows.filter((r) => r.kind === "cta");
    const captions = rows.filter((r) => r.kind === "caption");

    const hookDiversity = pctUnique(hooks.map((r) => r.content));
    const ctaVariety = pctUnique(ctas.map((r) => r.content));

    // Tone consistency proxy: percentage of memories without forbidden words.
    const forbidden = Array.isArray(brand.forbiddenWords)
      ? brand.forbiddenWords
      : parseStringArray(brand.forbiddenWords);
    const all = [...hooks, ...ctas, ...captions].map((r) =>
      r.content.toLowerCase(),
    );
    const clean = all.filter(
      (c) => !forbidden.some((w) => c.includes(w.toLowerCase())),
    ).length;
    const toneConsistency =
      all.length > 0 ? Math.round((clean / all.length) * 100) : 100;

    const score = Math.round(
      (toneConsistency + ctaVariety + hookDiversity) / 3,
    );

    return {
      score,
      breakdown: {
        toneConsistency,
        ctaVariety,
        hookDiversity,
      },
      sampleSize: all.length,
    };
  }

  async listForBrand(brandId: string, limit = 50) {
    const rows = await this.db
      .select()
      .from(memories)
      .where(eq(memories.brandId, brandId))
      .orderBy(desc(memories.createdAt))
      .limit(limit);
    return rows.map((r) => ({
      ...r,
      createdAt:
        r.createdAt instanceof Date ? r.createdAt.getTime() : r.createdAt,
    }));
  }

  async stats(brandId: string) {
    const [hooks, ctas, captions] = await Promise.all([
      this.db
        .select({ c: sql<number>`count(*)` })
        .from(memories)
        .where(and(eq(memories.brandId, brandId), eq(memories.kind, "hook"))),
      this.db
        .select({ c: sql<number>`count(*)` })
        .from(memories)
        .where(and(eq(memories.brandId, brandId), eq(memories.kind, "cta"))),
      this.db
        .select({ c: sql<number>`count(*)` })
        .from(memories)
        .where(
          and(eq(memories.brandId, brandId), eq(memories.kind, "caption")),
        ),
    ]);
    return {
      hooks: Number(hooks[0]?.c ?? 0),
      ctas: Number(ctas[0]?.c ?? 0),
      captions: Number(captions[0]?.c ?? 0),
    };
  }
}

function pctUnique(items: string[]): number {
  if (items.length === 0) return 100;
  const norm = items.map((i) => i.toLowerCase().replace(/\s+/g, " ").trim());
  const unique = new Set(norm).size;
  return Math.round((unique / items.length) * 100);
}

function parseStringArray(s: string | null | undefined): string[] {
  if (!s) return [];
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
