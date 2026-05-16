import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { imageGenerations, type ImageGeneration } from "@/db/schema";
import { newId } from "@/common/id";
import { GenerateImageDto } from "./dto";
import { AuthUser } from "@/common/types";
import { BrandsService } from "@/brands/brands.service";

function serialize(r: ImageGeneration) {
  return {
    ...r,
    createdAt: r.createdAt instanceof Date ? r.createdAt.getTime() : r.createdAt,
  };
}

@Injectable()
export class ImagesService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly brands: BrandsService,
  ) {}

  async list(organizationId: string, limit = 30) {
    const rows = await this.db
      .select()
      .from(imageGenerations)
      .where(eq(imageGenerations.organizationId, organizationId))
      .orderBy(desc(imageGenerations.createdAt))
      .limit(limit);
    return rows.map(serialize);
  }

  /**
   * Generates a design brief record. Real image-to-URL generation can be added
   * later (e.g. via OpenAI Images, Stability, or Z.ai's image endpoint).
   * For now we save the brief metadata so the UI has persistent history.
   */
  async generate(user: AuthUser, dto: GenerateImageDto) {
    const brand = dto.brandId
      ? await this.brands.findOne(user.organizationId, dto.brandId)
      : await this.brands.getDefault(user.organizationId);

    const id = newId("img");
    await this.db.insert(imageGenerations).values({
      id,
      organizationId: user.organizationId,
      brandId: brand.id,
      userId: user.userId,
      prompt: dto.prompt,
      brief: dto.brief ?? null,
      aspect: dto.aspect ?? "1:1",
      style: dto.style ?? null,
      imageUrl: null,
    });

    const rows = await this.db
      .select()
      .from(imageGenerations)
      .where(eq(imageGenerations.id, id))
      .limit(1);
    return serialize(rows[0]);
  }

  async remove(organizationId: string, id: string) {
    const found = await this.db
      .select()
      .from(imageGenerations)
      .where(
        and(
          eq(imageGenerations.id, id),
          eq(imageGenerations.organizationId, organizationId),
        ),
      )
      .limit(1);
    if (!found[0]) throw new NotFoundException();
    await this.db.delete(imageGenerations).where(eq(imageGenerations.id, id));
    return { ok: true };
  }
}
