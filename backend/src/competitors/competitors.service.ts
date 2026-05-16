import { Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import OpenAI from "openai";
import { and, desc, eq } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { competitors, type Competitor } from "@/db/schema";
import { newId } from "@/common/id";
import { AddCompetitorDto, UpdateCompetitorDto } from "./dto";
import { scrapeUrl } from "./scraper";
import { SettingsService } from "@/settings/settings.service";
import { parseModelJson, providerSupportsJsonMode } from "@/ai/parser";

function serialize(c: Competitor) {
  return {
    ...c,
    analysis: c.analysis ? safeJson(c.analysis) : null,
    lastAnalyzedAt:
      c.lastAnalyzedAt instanceof Date
        ? c.lastAnalyzedAt.getTime()
        : c.lastAnalyzedAt,
    createdAt:
      c.createdAt instanceof Date ? c.createdAt.getTime() : c.createdAt,
  };
}

function safeJson(s: string) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

@Injectable()
export class CompetitorsService {
  private readonly logger = new Logger(CompetitorsService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly settings: SettingsService,
  ) {}

  async list(organizationId: string) {
    const rows = await this.db
      .select()
      .from(competitors)
      .where(eq(competitors.organizationId, organizationId))
      .orderBy(desc(competitors.createdAt));
    return rows.map(serialize);
  }

  async findOne(organizationId: string, id: string) {
    const rows = await this.db
      .select()
      .from(competitors)
      .where(
        and(
          eq(competitors.id, id),
          eq(competitors.organizationId, organizationId),
        ),
      )
      .limit(1);
    if (!rows[0]) throw new NotFoundException("Competitor tidak ditemukan");
    return serialize(rows[0]);
  }

  async add(organizationId: string, dto: AddCompetitorDto) {
    const id = newId("cpt");
    await this.db.insert(competitors).values({
      id,
      organizationId,
      handle: dto.handle,
      url: dto.url ?? null,
      followers: dto.followers ?? 0,
      growthPct: dto.growthPct ?? 0,
    });
    return this.findOne(organizationId, id);
  }

  async update(organizationId: string, id: string, dto: UpdateCompetitorDto) {
    await this.findOne(organizationId, id);
    const update: Record<string, unknown> = {};
    if (dto.handle !== undefined) update.handle = dto.handle;
    if (dto.url !== undefined) update.url = dto.url;
    if (dto.followers !== undefined) update.followers = dto.followers;
    if (dto.growthPct !== undefined) update.growthPct = dto.growthPct;
    await this.db.update(competitors).set(update).where(eq(competitors.id, id));
    return this.findOne(organizationId, id);
  }

  /**
   * Real competitor analysis:
   *  1. Scrape URL (atau Instagram landing kalau handle saja)
   *  2. Send scraped content + handle ke AI dengan structured JSON schema
   *  3. Persist hasil insight
   */
  async analyze(organizationId: string, id: string) {
    const c = await this.findOne(organizationId, id);

    // 1. Scrape — prefer explicit URL, otherwise Instagram public landing
    const targetUrl =
      c.url || `https://www.instagram.com/${c.handle.replace(/^@/, "")}/`;
    const scraped = await scrapeUrl(targetUrl);
    this.logger.log(
      `Scraped ${targetUrl}: ok=${scraped.ok} title="${scraped.title?.slice(0, 60)}"`,
    );

    // 2. AI analysis
    const aiCfg = await this.settings.resolveAiConfig(organizationId);
    let analysis: Record<string, unknown>;
    let source: "ai" | "heuristic" = "heuristic";

    if (aiCfg.apiKey) {
      try {
        const openai = new OpenAI({
          apiKey: aiCfg.apiKey,
          baseURL: aiCfg.baseUrl,
        });
        const provider =
          aiCfg.provider ??
          (aiCfg.baseUrl?.includes("googleapis.com") ? "gemini" : "openai");

        const sys = [
          "You are a marketing competitive intelligence analyst.",
          "Analyze the given competitor and return ONLY valid JSON in the schema described.",
          "Use Bahasa Indonesia for the suggestion field.",
          "Be specific and actionable, not generic.",
        ].join(" ");

        const usr = JSON.stringify({
          task: "Analyze competitor",
          handle: c.handle,
          url: targetUrl,
          scraped: {
            title: scraped.title ?? null,
            description: scraped.description ?? null,
            siteName: scraped.ogSiteName ?? null,
            bodyExcerpt: scraped.bodyText ?? null,
            topWords: scraped.topWords ?? [],
          },
          schema: {
            tone: [
              { label: "Friendly | Bold | Educational | Luxury | Playful | Professional", value: "0-100 (must sum to ~100)" },
            ],
            cta: [
              { label: "Soft suggestive | Direct action | FOMO/urgency | Educational", value: "0-100" },
            ],
            keywords: ["array of 6-10 most relevant brand keywords"],
            contentMix: [
              { label: "Reels | Carousel | Single image | Story | Video | Article", value: "0-100" },
            ],
            suggestion:
              "1-2 paragraf saran differentiation untuk brand kita (max 240 kata)",
            angles: ["3 angle konten konkret yang belum ada di competitor"],
          },
        });

        const completion = await openai.chat.completions.create({
          model: aiCfg.model,
          ...(providerSupportsJsonMode(provider)
            ? { response_format: { type: "json_object" as const } }
            : {}),
          messages: [
            { role: "system", content: sys },
            { role: "user", content: usr },
          ],
        });

        const content = completion.choices[0]?.message?.content ?? "{}";
        const parsed = parseModelJson(content);
        if (parsed && typeof parsed === "object") {
          analysis = parsed as Record<string, unknown>;
          source = "ai";
        } else {
          analysis = this.heuristicAnalysis(scraped);
        }
      } catch (e) {
        this.logger.warn(
          `AI analysis failed, falling back to heuristic: ${e instanceof Error ? e.message : String(e)}`,
        );
        analysis = this.heuristicAnalysis(scraped);
      }
    } else {
      analysis = this.heuristicAnalysis(scraped);
    }

    // Add provenance metadata
    const enriched = {
      ...analysis,
      source,
      scraped: {
        ok: scraped.ok,
        url: scraped.url,
        title: scraped.title ?? null,
        error: scraped.error ?? null,
      },
    };

    await this.db
      .update(competitors)
      .set({
        analysis: JSON.stringify(enriched),
        lastAnalyzedAt: new Date(),
      })
      .where(eq(competitors.id, c.id));

    return this.findOne(organizationId, id);
  }

  /**
   * Fallback: derive a usable analysis just from scraped data when AI is
   * unavailable. Better than the static template we had before.
   */
  private heuristicAnalysis(scraped: Awaited<ReturnType<typeof scrapeUrl>>) {
    const desc = scraped.description ?? "";
    const isLuxury = /luxur|premium|eksklusi|exclusive|crafted/i.test(desc);
    const isPlayful = /fun|playful|unik|kreatif|seru/i.test(desc);

    return {
      tone: isLuxury
        ? [
            { label: "Luxury", value: 50 },
            { label: "Educational", value: 30 },
            { label: "Friendly", value: 20 },
          ]
        : isPlayful
          ? [
              { label: "Playful", value: 50 },
              { label: "Friendly", value: 35 },
              { label: "Bold", value: 15 },
            ]
          : [
              { label: "Friendly", value: 60 },
              { label: "Educational", value: 25 },
              { label: "Bold", value: 15 },
            ],
      cta: [
        { label: "Soft suggestive", value: 45 },
        { label: "Direct action", value: 40 },
        { label: "FOMO / urgency", value: 15 },
      ],
      keywords: scraped.topWords?.slice(0, 8) ?? [],
      contentMix: [
        { label: "Reels", value: 40 },
        { label: "Carousel", value: 30 },
        { label: "Single image", value: 20 },
        { label: "Story", value: 10 },
      ],
      suggestion: scraped.ok
        ? `Berdasarkan halaman "${scraped.title ?? scraped.url}", competitor fokus pada ${scraped.topWords?.slice(0, 3).join(", ") ?? "topik umum"}. Differentiate dengan tone yang lebih tajam dan angle yang belum mereka cover.`
        : `Halaman tidak bisa di-scrape (${scraped.error ?? "unknown"}). Tambahkan AI key di Settings untuk analisis lebih dalam.`,
      angles: [
        "Founder story behind-the-scenes",
        "Comparison content (versus generic alternatives)",
        "Customer transformation testimonial",
      ],
    };
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    await this.db.delete(competitors).where(eq(competitors.id, id));
    return { ok: true };
  }
}
