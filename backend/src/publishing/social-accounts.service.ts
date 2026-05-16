import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { socialAccounts, type SocialAccount } from "@/db/schema";
import { newId } from "@/common/id";
import { decryptSecret, encryptSecret, maskSecret } from "@/common/crypto";

export interface ConnectMockInput {
  platform?: string;
  handle: string;
}

export interface ConnectRealInput {
  platform: "instagram" | "facebook" | "tiktok" | "linkedin" | "twitter";
  accountId: string;
  handle: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  scopes?: string[];
}

function publicView(s: SocialAccount) {
  return {
    id: s.id,
    platform: s.platform,
    accountId: s.accountId,
    handle: s.handle,
    status: s.status,
    lastError: s.lastError,
    expiresAt:
      s.expiresAt instanceof Date ? s.expiresAt.getTime() : s.expiresAt,
    accessTokenMasked: s.accessTokenEnc
      ? maskSecret(safeDecrypt(s.accessTokenEnc))
      : null,
    scopes: s.scopes ? safeJsonArray(s.scopes) : [],
    createdAt:
      s.createdAt instanceof Date ? s.createdAt.getTime() : s.createdAt,
  };
}

function safeJsonArray(s: string): string[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function safeDecrypt(s: string): string {
  try {
    return decryptSecret(s);
  } catch {
    return "";
  }
}

@Injectable()
export class SocialAccountsService {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async list(organizationId: string) {
    const rows = await this.db
      .select()
      .from(socialAccounts)
      .where(eq(socialAccounts.organizationId, organizationId))
      .orderBy(desc(socialAccounts.createdAt));
    return rows.map(publicView);
  }

  async findOne(organizationId: string, id: string) {
    const rows = await this.db
      .select()
      .from(socialAccounts)
      .where(
        and(
          eq(socialAccounts.id, id),
          eq(socialAccounts.organizationId, organizationId),
        ),
      )
      .limit(1);
    if (!rows[0]) throw new NotFoundException("Social account tidak ditemukan");
    return rows[0];
  }

  async connectMock(organizationId: string, dto: ConnectMockInput) {
    const id = newId("sac");
    const platform = dto.platform || "mock";
    await this.db.insert(socialAccounts).values({
      id,
      organizationId,
      platform,
      accountId: `mock-${id}`,
      handle: dto.handle,
      accessTokenEnc: encryptSecret("mock-token-" + id),
      status: "connected",
      scopes: JSON.stringify(["mock:publish"]),
    });
    const a = await this.findOne(organizationId, id);
    return publicView(a);
  }

  async connectReal(organizationId: string, dto: ConnectRealInput) {
    const id = newId("sac");
    await this.db.insert(socialAccounts).values({
      id,
      organizationId,
      platform: dto.platform,
      accountId: dto.accountId,
      handle: dto.handle,
      accessTokenEnc: encryptSecret(dto.accessToken),
      refreshTokenEnc: dto.refreshToken
        ? encryptSecret(dto.refreshToken)
        : null,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      scopes: dto.scopes ? JSON.stringify(dto.scopes) : null,
      status: "connected",
    });
    const a = await this.findOne(organizationId, id);
    return publicView(a);
  }

  async disconnect(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    await this.db
      .delete(socialAccounts)
      .where(eq(socialAccounts.id, id));
    return { ok: true };
  }

  /**
   * Internal — returns decrypted access token for use by publish providers.
   * Called only from PublishingService (not exposed via HTTP).
   */
  async resolveToken(organizationId: string, id: string) {
    const account = await this.findOne(organizationId, id);
    return {
      account: publicView(account),
      accessToken: account.accessTokenEnc
        ? safeDecrypt(account.accessTokenEnc)
        : "",
    };
  }
}
