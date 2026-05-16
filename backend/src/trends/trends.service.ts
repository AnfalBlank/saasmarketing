import { Injectable, Logger } from "@nestjs/common";
import OpenAI from "openai";
import { AuthUser } from "@/common/types";
import { BrandsService } from "@/brands/brands.service";
import { SettingsService } from "@/settings/settings.service";
import { parseModelJson, providerSupportsJsonMode } from "@/ai/parser";
import { PredictTrendsDto } from "./dto";

interface PredictionItem {
  label: string;
  category: "topic" | "format" | "keyword" | "hashtag";
  rising: number; // 0-100
  why: string;
  exampleAngles: string[];
}

interface PredictionResult {
  niche: string;
  horizon: "1w" | "1m" | "3m";
  generatedAt: number;
  source: "ai" | "heuristic";
  predictions: PredictionItem[];
  recommendedActions: string[];
}

export type TrendPrediction = PredictionResult;
export type TrendPredictionItem = PredictionItem;

@Injectable()
export class TrendsService {
  private readonly logger = new Logger(TrendsService.name);

  constructor(
    private readonly brands: BrandsService,
    private readonly settings: SettingsService,
  ) {}

  async predict(
    user: AuthUser,
    dto: PredictTrendsDto,
  ): Promise<PredictionResult> {
    const brand = dto.brandId
      ? await this.brands.findOne(user.organizationId, dto.brandId)
      : await this.brands.getDefault(user.organizationId);
    const niche = dto.niche?.trim() || brand.industry || brand.name;
    const horizon: "1w" | "1m" | "3m" = dto.horizon ?? "1m";

    const aiCfg = await this.settings.resolveAiConfig(user.organizationId);
    if (!aiCfg.apiKey) {
      return this.heuristic(niche, horizon);
    }

    try {
      const openai = new OpenAI({
        apiKey: aiCfg.apiKey,
        baseURL: aiCfg.baseUrl,
      });
      const provider =
        aiCfg.provider ??
        (aiCfg.baseUrl?.includes("googleapis.com") ? "gemini" : "openai");

      const sys = [
        "You are a social media trends forecaster.",
        "Use your knowledge of recent platform behavior, search trends, and cultural cycles to project what is likely to gain traction in the requested niche & horizon.",
        "Respond ONLY with valid JSON matching the schema. Use Bahasa Indonesia for human-readable fields.",
        "Do not invent specific stats — use rising score 0-100 to express subjective momentum.",
      ].join(" ");

      const usr = JSON.stringify({
        task: "Predict trending topics, formats, keywords, and hashtags",
        niche,
        horizon,
        brand: { tone: brand.toneOfVoice, audience: brand.targetAudience },
        schema: {
          predictions: [
            {
              label: "string",
              category: "topic | format | keyword | hashtag",
              rising: "number 0-100",
              why: "1 sentence explanation",
              exampleAngles: ["2-3 short angle ideas"],
            },
          ],
          recommendedActions: ["3-5 actionable items for the brand"],
        },
        instructions:
          "Return 8-12 predictions covering topics + formats + keywords + hashtags. Mix high-rising (>70) with safer mid-rising (40-70).",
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
      const predictions = Array.isArray(
        (parsed as { predictions?: unknown }).predictions,
      )
        ? ((parsed as { predictions: PredictionItem[] }).predictions ?? [])
        : [];
      const recommendedActions = Array.isArray(
        (parsed as { recommendedActions?: unknown }).recommendedActions,
      )
        ? ((parsed as { recommendedActions: string[] }).recommendedActions ?? [])
        : [];

      if (predictions.length === 0) return this.heuristic(niche, horizon);

      return {
        niche,
        horizon,
        generatedAt: Date.now(),
        source: "ai",
        predictions: predictions
          .filter((p) => typeof p.label === "string")
          .map((p) => ({
            label: p.label,
            category: this.normalizeCategory(p.category),
            rising: clampNumber(p.rising, 0, 100),
            why: p.why ?? "",
            exampleAngles: Array.isArray(p.exampleAngles)
              ? p.exampleAngles.slice(0, 4)
              : [],
          })),
        recommendedActions: recommendedActions.slice(0, 6),
      };
    } catch (e) {
      this.logger.warn(
        `Trend AI failed, fallback to heuristic: ${e instanceof Error ? e.message : e}`,
      );
      return this.heuristic(niche, horizon);
    }
  }

  private normalizeCategory(c: unknown): PredictionItem["category"] {
    if (c === "topic" || c === "format" || c === "keyword" || c === "hashtag")
      return c;
    return "topic";
  }

  private heuristic(
    niche: string,
    horizon: "1w" | "1m" | "3m",
  ): PredictionResult {
    return {
      niche,
      horizon,
      generatedAt: Date.now(),
      source: "heuristic",
      predictions: [
        {
          label: "Behind-the-scene founder",
          category: "topic",
          rising: 78,
          why: "Authenticity content tetap mendominasi engagement reels.",
          exampleAngles: [
            "Day in the life founder",
            "Cerita awal mula brand",
            "Kesalahan yang pernah dilakukan",
          ],
        },
        {
          label: "POV format",
          category: "format",
          rising: 72,
          why: "POV camera angle masih scroll-stopping di IG/TikTok.",
          exampleAngles: ["POV: kamu first time pakai", "POV: hari kerja produktif"],
        },
        {
          label: "Comparison content",
          category: "format",
          rising: 65,
          why: "Side-by-side compare drives saves dan shares.",
          exampleAngles: ["A vs B test", "Generic vs premium"],
        },
        {
          label: niche.toLowerCase().includes("parfum")
            ? "aroma signature"
            : `${niche} signature`,
          category: "keyword",
          rising: 60,
          why: "Keyword identitas brand naik sejalan dengan personalization trend.",
          exampleAngles: ["Quiz aroma signature", "Spotify-style profile"],
        },
        {
          label: "#" + niche.replace(/\s+/g, "").toLowerCase(),
          category: "hashtag",
          rising: 55,
          why: "Niche hashtag membantu discoverability.",
          exampleAngles: ["Konsisten pakai di setiap post"],
        },
      ],
      recommendedActions: [
        "Post 1 reel behind-the-scene per minggu",
        "Coba 1 carousel comparison content per dua minggu",
        "Konsisten pakai 1 niche hashtag utama di setiap post",
        "Generate quiz konten untuk personalization angle",
      ],
    };
  }
}

function clampNumber(v: unknown, min: number, max: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.round(n)));
}
