import { Inject, Injectable, Logger, HttpException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import OpenAI from "openai";
import { and, desc, eq, sum } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { aiGenerations } from "@/db/schema";
import { newId } from "@/common/id";
import { AuthUser } from "@/common/types";
import { BrandsService } from "@/brands/brands.service";
import { GenerateDto } from "./dto";
import { systemPrompt, userPrompt } from "./prompts";
import { mockResponse } from "./mock";
import { parseOpenAIError } from "./error";
import { parseModelJson, providerSupportsJsonMode } from "./parser";
import { MemoryService } from "@/memory/memory.service";
import { SettingsService } from "@/settings/settings.service";

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly config: ConfigService,
    private readonly brands: BrandsService,
    private readonly memory: MemoryService,
    private readonly settings: SettingsService,
  ) {}

  /**
   * Resolve provider per request (BYOK takes precedence over env).
   * Returns null openai client → caller falls back to mock.
   */
  private async resolveClient(organizationId: string) {
    const cfg = await this.settings.resolveAiConfig(organizationId);
    const providerName =
      cfg.provider ??
      (cfg.baseUrl?.includes("z.ai")
        ? "zai"
        : cfg.baseUrl?.includes("googleapis.com")
          ? "gemini"
          : cfg.baseUrl?.includes("groq.com")
            ? "groq"
            : cfg.baseUrl?.includes("openrouter.ai")
              ? "openrouter"
              : "openai");
    const openai = cfg.apiKey
      ? new OpenAI({ apiKey: cfg.apiKey, baseURL: cfg.baseUrl })
      : null;
    return { openai, model: cfg.model, providerName, source: cfg.source };
  }

  async generate(user: AuthUser, dto: GenerateDto) {
    // Resolve brand context (provided id, or default for org)
    const brand = dto.brandId
      ? await this.brands.findOne(user.organizationId, dto.brandId)
      : await this.brands.getDefault(user.organizationId);

    // Resolve AI client (BYOK > env)
    const { openai, model, providerName } = await this.resolveClient(
      user.organizationId,
    );

    // Inject brand memory so the model avoids repeating prior hooks/CTAs.
    const memory = await this.memory.recentForPrompt(brand.id, 8);

    const sys = systemPrompt(brand, memory);
    const usr = userPrompt(dto.tool, dto as unknown as Record<string, string | undefined>);

    const generationId = newId("gen");
    const startedAt = Date.now();

    if (!openai) {
      const data = mockResponse(dto.tool, dto as unknown as Record<string, string | undefined>);
      const result = JSON.stringify(data);
      await this.db.insert(aiGenerations).values({
        id: generationId,
        organizationId: user.organizationId,
        brandId: brand.id,
        userId: user.userId,
        tool: dto.tool,
        model: "mock",
        prompt: usr,
        response: result,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        costUsd: 0,
        status: "success",
      });
      await this.captureMemory(brand.id, dto.tool, generationId, data);
      return {
        id: generationId,
        tool: dto.tool,
        brandId: brand.id,
        model: "mock",
        durationMs: Date.now() - startedAt,
        usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
        data,
      };
    }

    try {
      const supportsJsonMode = providerSupportsJsonMode(providerName);
      const completion = await openai.chat.completions.create({
        model,
        ...(supportsJsonMode
          ? { response_format: { type: "json_object" as const } }
          : {}),
        messages: [
          { role: "system", content: sys },
          { role: "user", content: usr },
        ],
      });

      const choice = completion.choices[0];
      const content = choice?.message?.content ?? "{}";
      const data = parseModelJson(content);

      const usage = completion.usage;
      await this.db.insert(aiGenerations).values({
        id: generationId,
        organizationId: user.organizationId,
        brandId: brand.id,
        userId: user.userId,
        tool: dto.tool,
        model,
        prompt: usr,
        response: content,
        promptTokens: usage?.prompt_tokens ?? 0,
        completionTokens: usage?.completion_tokens ?? 0,
        totalTokens: usage?.total_tokens ?? 0,
        costUsd: 0,
        status: "success",
      });

      // Persist hook/CTA/caption snippets so the next generation can avoid
      // repeating them.
      await this.captureMemory(brand.id, dto.tool, generationId, data);

      return {
        id: generationId,
        tool: dto.tool,
        brandId: brand.id,
        model,
        durationMs: Date.now() - startedAt,
        usage: {
          promptTokens: usage?.prompt_tokens ?? 0,
          completionTokens: usage?.completion_tokens ?? 0,
          totalTokens: usage?.total_tokens ?? 0,
        },
        data,
      };
    } catch (err) {
      const { httpStatus, code, friendly, raw } = parseOpenAIError(err);
      this.logger.error(
        `AI generation failed [${code ?? "unknown"} / ${httpStatus ?? "?"}]: ${raw}`,
      );
      await this.db.insert(aiGenerations).values({
        id: generationId,
        organizationId: user.organizationId,
        brandId: brand.id,
        userId: user.userId,
        tool: dto.tool,
        model,
        prompt: usr,
        response: null,
        status: "failed",
        error: `${code ?? "error"}: ${raw}`.slice(0, 1000),
      });
      throw new HttpException(
        {
          statusCode: httpStatus ?? 500,
          error: code ?? "ai_generation_failed",
          message: friendly,
        },
        httpStatus ?? 500,
      );
    }
  }

  async history(organizationId: string, limit = 25) {
    const rows = await this.db
      .select()
      .from(aiGenerations)
      .where(eq(aiGenerations.organizationId, organizationId))
      .orderBy(desc(aiGenerations.createdAt))
      .limit(limit);

    return rows.map((r) => ({
      id: r.id,
      tool: r.tool,
      model: r.model,
      status: r.status,
      promptTokens: r.promptTokens,
      completionTokens: r.completionTokens,
      totalTokens: r.totalTokens,
      createdAt: r.createdAt,
      brandId: r.brandId,
    }));
  }

  async usage(organizationId: string) {
    const rows = await this.db
      .select({
        total: sum(aiGenerations.totalTokens),
      })
      .from(aiGenerations)
      .where(
        and(
          eq(aiGenerations.organizationId, organizationId),
          eq(aiGenerations.status, "success"),
        ),
      );
    const totalTokens = Number(rows[0]?.total ?? 0);
    const generations = await this.db
      .select()
      .from(aiGenerations)
      .where(eq(aiGenerations.organizationId, organizationId));
    return {
      totalGenerations: generations.length,
      totalTokens,
      monthlyQuota: 2000,
    };
  }

  /**
   * Extract hook/CTA/caption snippets from a generation result and persist
   * them via MemoryService. Best-effort — failures are logged but don't
   * affect the user-facing response.
   */
  private async captureMemory(
    brandId: string,
    tool: string,
    generationId: string,
    data: unknown,
  ): Promise<void> {
    try {
      const obj = (data ?? {}) as Record<string, unknown>;

      if (tool === "caption" && Array.isArray(obj.variants)) {
        for (const v of obj.variants as Array<Record<string, unknown>>) {
          const text = typeof v.text === "string" ? v.text : "";
          await this.memory.remember({
            brandId,
            caption: text,
            hook: extractFirstLine(text),
            cta: extractCta(text),
            source: generationId,
            tool,
          });
        }
      } else if (tool === "ideas" && Array.isArray(obj.ideas)) {
        for (const it of obj.ideas as Array<Record<string, unknown>>) {
          await this.memory.remember({
            brandId,
            hook: typeof it.hook === "string" ? it.hook : undefined,
            caption: typeof it.title === "string" ? it.title : undefined,
            source: generationId,
            tool,
          });
        }
      } else if (tool === "script" && Array.isArray(obj.script)) {
        const first = (obj.script as Array<Record<string, unknown>>)[0];
        await this.memory.remember({
          brandId,
          hook: typeof first?.voiceover === "string" ? first.voiceover : undefined,
          source: generationId,
          tool,
        });
      } else if (tool === "carousel" && Array.isArray(obj.slides)) {
        const slides = obj.slides as Array<Record<string, unknown>>;
        const hook = slides.find((s) => s.role === "hook")?.text;
        const cta = slides.find((s) => s.role === "cta")?.text;
        await this.memory.remember({
          brandId,
          hook: typeof hook === "string" ? hook : undefined,
          cta: typeof cta === "string" ? cta : undefined,
          source: generationId,
          tool,
        });
      }
    } catch (e) {
      this.logger.warn(
        `captureMemory failed for ${tool}/${generationId}: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }
}

function extractFirstLine(text: string): string | undefined {
  const line = text
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.length > 0);
  return line?.slice(0, 200);
}

function extractCta(text: string): string | undefined {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  // Heuristic: last short line with a verb is usually the CTA.
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i];
    if (l.length < 80 && /(cek|pesan|klik|beli|kunjungi|tap|swipe|hubungi|daftar|order|bio)/i.test(l)) {
      return l;
    }
  }
  return undefined;
}
