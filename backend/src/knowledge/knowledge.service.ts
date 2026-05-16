import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq, inArray } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { brandKnowledge, brands } from "@/db/schema";
import { newId } from "@/common/id";
import { AddKnowledgeDto, AddUrlDto } from "./dto";
import { BrandsService } from "@/brands/brands.service";

@Injectable()
export class KnowledgeService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly brandsService: BrandsService,
  ) {}

  private async brandIdsForOrg(organizationId: string) {
    const rows = await this.db
      .select({ id: brands.id })
      .from(brands)
      .where(eq(brands.organizationId, organizationId));
    return rows.map((r) => r.id);
  }

  async list(organizationId: string, brandId?: string) {
    const brandIds = brandId
      ? [brandId]
      : await this.brandIdsForOrg(organizationId);
    if (brandIds.length === 0) return [];
    const rows = await this.db
      .select()
      .from(brandKnowledge)
      .where(inArray(brandKnowledge.brandId, brandIds))
      .orderBy(desc(brandKnowledge.createdAt));
    return rows.map((r) => ({
      ...r,
      createdAt: r.createdAt instanceof Date ? r.createdAt.getTime() : r.createdAt,
    }));
  }

  async create(organizationId: string, dto: AddKnowledgeDto) {
    const brand = dto.brandId
      ? await this.brandsService.findOne(organizationId, dto.brandId)
      : await this.brandsService.getDefault(organizationId);

    const id = newId("kb");
    await this.db.insert(brandKnowledge).values({
      id,
      brandId: brand.id,
      type: dto.type,
      name: dto.name,
      source: dto.source ?? null,
      content: dto.content ?? null,
      sizeBytes: dto.sizeBytes ?? 0,
      status: "indexed",
    });

    const rows = await this.db
      .select()
      .from(brandKnowledge)
      .where(eq(brandKnowledge.id, id))
      .limit(1);
    return rows[0];
  }

  async addUrl(organizationId: string, dto: AddUrlDto) {
    return this.create(organizationId, {
      brandId: dto.brandId,
      type: "url",
      name: dto.url,
      source: dto.url,
      content: null,
      sizeBytes: 0,
    });
  }

  async remove(organizationId: string, id: string) {
    const brandIds = await this.brandIdsForOrg(organizationId);
    const found = await this.db
      .select()
      .from(brandKnowledge)
      .where(
        and(
          eq(brandKnowledge.id, id),
          inArray(brandKnowledge.brandId, brandIds),
        ),
      )
      .limit(1);
    if (!found[0]) throw new NotFoundException();
    await this.db.delete(brandKnowledge).where(eq(brandKnowledge.id, id));
    return { ok: true };
  }
}
