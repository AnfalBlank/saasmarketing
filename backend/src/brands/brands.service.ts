import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { brands, type Brand } from "@/db/schema";
import { CreateBrandDto, UpdateBrandDto } from "./dto";
import { newId } from "@/common/id";

function serialize(b: Brand) {
  return {
    ...b,
    forbiddenWords: parseJson<string[]>(b.forbiddenWords) ?? [],
    preferredHashtags: parseJson<string[]>(b.preferredHashtags) ?? [],
    brandColors:
      parseJson<{ name: string; hex: string }[]>(b.brandColors) ?? [],
    rules: parseJson<string[]>(b.rules) ?? [],
  };
}

function parseJson<T>(v: string | null | undefined): T | null {
  if (!v) return null;
  try {
    return JSON.parse(v) as T;
  } catch {
    return null;
  }
}

@Injectable()
export class BrandsService {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async listForOrg(organizationId: string) {
    const rows = await this.db
      .select()
      .from(brands)
      .where(eq(brands.organizationId, organizationId))
      .orderBy(desc(brands.createdAt));
    return rows.map(serialize);
  }

  async findOne(organizationId: string, id: string) {
    const rows = await this.db
      .select()
      .from(brands)
      .where(and(eq(brands.id, id), eq(brands.organizationId, organizationId)))
      .limit(1);
    if (!rows[0]) throw new NotFoundException("Brand tidak ditemukan");
    return serialize(rows[0]);
  }

  async create(organizationId: string, dto: CreateBrandDto) {
    const id = newId("brd");
    await this.db.insert(brands).values({
      id,
      organizationId,
      name: dto.name,
      description: dto.description ?? null,
      industry: dto.industry ?? null,
      targetAudience: dto.targetAudience ?? null,
      toneOfVoice: dto.toneOfVoice ?? null,
      ctaStyle: dto.ctaStyle ?? null,
      writingStyle: dto.writingStyle ?? null,
      forbiddenWords: dto.forbiddenWords ? JSON.stringify(dto.forbiddenWords) : null,
      preferredHashtags: dto.preferredHashtags
        ? JSON.stringify(dto.preferredHashtags)
        : null,
      brandColors: dto.brandColors ? JSON.stringify(dto.brandColors) : null,
      rules: dto.rules ? JSON.stringify(dto.rules) : null,
    });
    return this.findOne(organizationId, id);
  }

  async update(organizationId: string, id: string, dto: UpdateBrandDto) {
    const exists = await this.findOne(organizationId, id);
    if (!exists) throw new NotFoundException();

    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (dto.name !== undefined) update.name = dto.name;
    if (dto.description !== undefined) update.description = dto.description;
    if (dto.industry !== undefined) update.industry = dto.industry;
    if (dto.targetAudience !== undefined)
      update.targetAudience = dto.targetAudience;
    if (dto.toneOfVoice !== undefined) update.toneOfVoice = dto.toneOfVoice;
    if (dto.ctaStyle !== undefined) update.ctaStyle = dto.ctaStyle;
    if (dto.writingStyle !== undefined) update.writingStyle = dto.writingStyle;
    if (dto.forbiddenWords !== undefined)
      update.forbiddenWords = JSON.stringify(dto.forbiddenWords);
    if (dto.preferredHashtags !== undefined)
      update.preferredHashtags = JSON.stringify(dto.preferredHashtags);
    if (dto.brandColors !== undefined)
      update.brandColors = JSON.stringify(dto.brandColors);
    if (dto.rules !== undefined) update.rules = JSON.stringify(dto.rules);
    if (dto.logoUrl !== undefined) update.logoUrl = dto.logoUrl;
    if (dto.logoDarkUrl !== undefined) update.logoDarkUrl = dto.logoDarkUrl;

    await this.db.update(brands).set(update).where(eq(brands.id, id));
    return this.findOne(organizationId, id);
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    await this.db.delete(brands).where(eq(brands.id, id));
    return { ok: true };
  }

  async getDefault(organizationId: string) {
    const list = await this.listForOrg(organizationId);
    if (list.length === 0) {
      throw new ForbiddenException("Workspace belum memiliki brand");
    }
    return list[list.length - 1]; // oldest as default
  }
}
