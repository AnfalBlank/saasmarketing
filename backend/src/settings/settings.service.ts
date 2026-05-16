import { Inject, Injectable } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { orgSettings, type OrgSettings } from "@/db/schema";
import { decryptSecret, encryptSecret, maskSecret } from "@/common/crypto";
import { UpdateSettingsDto } from "./dto";

export interface ResolvedAiConfig {
  apiKey: string | undefined;
  baseUrl: string | undefined;
  model: string;
  provider: string;
  source: "byok" | "env";
}

@Injectable()
export class SettingsService {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async get(organizationId: string) {
    const rows = await this.db
      .select()
      .from(orgSettings)
      .where(eq(orgSettings.organizationId, organizationId))
      .limit(1);
    const s = rows[0];
    return this.serialize(s);
  }

  async upsert(organizationId: string, dto: UpdateSettingsDto) {
    const existing = await this.db
      .select()
      .from(orgSettings)
      .where(eq(orgSettings.organizationId, organizationId))
      .limit(1);

    const update: Record<string, unknown> = {
      updatedAt: new Date(),
    };
    if (dto.aiProvider !== undefined) update.aiProvider = dto.aiProvider;
    if (dto.aiBaseUrl !== undefined) update.aiBaseUrl = dto.aiBaseUrl;
    if (dto.aiModel !== undefined) update.aiModel = dto.aiModel;
    if (dto.notifyEmail !== undefined) update.notifyEmail = dto.notifyEmail;

    if (dto.aiApiKey !== undefined) {
      update.aiApiKeyEncrypted = dto.aiApiKey
        ? encryptSecret(dto.aiApiKey)
        : null;
    }

    if (existing[0]) {
      await this.db
        .update(orgSettings)
        .set(update)
        .where(eq(orgSettings.organizationId, organizationId));
    } else {
      await this.db.insert(orgSettings).values({
        organizationId,
        ...(update as Record<string, never>),
      });
    }
    return this.get(organizationId);
  }

  /**
   * Resolve AI config: prefer org BYOK, fall back to env. Returns plain key
   * (decrypted) for use by the AI service only.
   */
  async resolveAiConfig(organizationId: string): Promise<ResolvedAiConfig> {
    const rows = await this.db
      .select()
      .from(orgSettings)
      .where(eq(orgSettings.organizationId, organizationId))
      .limit(1);
    const s = rows[0];
    if (s && s.aiApiKeyEncrypted) {
      return {
        apiKey: decryptSecret(s.aiApiKeyEncrypted),
        baseUrl: s.aiBaseUrl ?? undefined,
        model: s.aiModel ?? process.env.AI_MODEL ?? "gpt-4o-mini",
        provider: s.aiProvider ?? "byok",
        source: "byok",
      };
    }
    return {
      apiKey: process.env.AI_API_KEY ?? process.env.OPENAI_API_KEY,
      baseUrl: process.env.AI_BASE_URL ?? process.env.OPENAI_BASE_URL,
      model: process.env.AI_MODEL ?? process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      provider: process.env.AI_PROVIDER ?? "openai",
      source: "env",
    };
  }

  private serialize(s: OrgSettings | undefined) {
    if (!s) {
      return {
        aiProvider: null,
        aiBaseUrl: null,
        aiModel: null,
        aiKeyMasked: null,
        hasCustomKey: false,
        notifyEmail: true,
      };
    }
    let masked: string | null = null;
    if (s.aiApiKeyEncrypted) {
      try {
        masked = maskSecret(decryptSecret(s.aiApiKeyEncrypted));
      } catch {
        masked = "••••••••";
      }
    }
    return {
      aiProvider: s.aiProvider,
      aiBaseUrl: s.aiBaseUrl,
      aiModel: s.aiModel,
      aiKeyMasked: masked,
      hasCustomKey: !!s.aiApiKeyEncrypted,
      notifyEmail: !!s.notifyEmail,
    };
  }
}
