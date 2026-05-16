import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq, inArray } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { brands, campaigns, type Campaign } from "@/db/schema";
import { CreateCampaignDto, UpdateCampaignDto } from "./dto";
import { newId } from "@/common/id";
import { BrandsService } from "@/brands/brands.service";

function serialize(c: Campaign) {
  return {
    ...c,
    startDate: c.startDate instanceof Date ? c.startDate.getTime() : c.startDate,
    endDate: c.endDate instanceof Date ? c.endDate.getTime() : c.endDate,
    createdAt: c.createdAt instanceof Date ? c.createdAt.getTime() : c.createdAt,
  };
}

@Injectable()
export class CampaignsService {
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

  async list(organizationId: string) {
    const brandIds = await this.brandIdsForOrg(organizationId);
    if (brandIds.length === 0) return [];
    const rows = await this.db
      .select()
      .from(campaigns)
      .where(inArray(campaigns.brandId, brandIds))
      .orderBy(desc(campaigns.createdAt));
    return rows.map(serialize);
  }

  async findOne(organizationId: string, id: string) {
    const brandIds = await this.brandIdsForOrg(organizationId);
    const rows = await this.db
      .select()
      .from(campaigns)
      .where(and(eq(campaigns.id, id), inArray(campaigns.brandId, brandIds)))
      .limit(1);
    if (!rows[0]) throw new NotFoundException("Campaign tidak ditemukan");
    return serialize(rows[0]);
  }

  async create(organizationId: string, dto: CreateCampaignDto) {
    const brand = dto.brandId
      ? await this.brandsService.findOne(organizationId, dto.brandId)
      : await this.brandsService.getDefault(organizationId);
    const id = newId("cmp");
    await this.db.insert(campaigns).values({
      id,
      brandId: brand.id,
      name: dto.name,
      objective: dto.objective ?? null,
      startDate: dto.startDate ? new Date(dto.startDate) : null,
      endDate: dto.endDate ? new Date(dto.endDate) : null,
      status: dto.status ?? "active",
    });
    return this.findOne(organizationId, id);
  }

  async update(organizationId: string, id: string, dto: UpdateCampaignDto) {
    await this.findOne(organizationId, id);
    const update: Record<string, unknown> = {};
    if (dto.name !== undefined) update.name = dto.name;
    if (dto.objective !== undefined) update.objective = dto.objective;
    if (dto.status !== undefined) update.status = dto.status;
    if (dto.startDate !== undefined)
      update.startDate = dto.startDate ? new Date(dto.startDate) : null;
    if (dto.endDate !== undefined)
      update.endDate = dto.endDate ? new Date(dto.endDate) : null;
    await this.db.update(campaigns).set(update).where(eq(campaigns.id, id));
    return this.findOne(organizationId, id);
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    await this.db.delete(campaigns).where(eq(campaigns.id, id));
    return { ok: true };
  }
}
