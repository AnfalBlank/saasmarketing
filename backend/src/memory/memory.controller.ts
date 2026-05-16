import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "@/auth/jwt-auth.guard";
import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/types";
import { MemoryService } from "./memory.service";
import { BrandsService } from "@/brands/brands.service";

@UseGuards(JwtAuthGuard)
@Controller()
export class MemoryController {
  constructor(
    private readonly memory: MemoryService,
    private readonly brands: BrandsService,
  ) {}

  @Get("brands/:id/memory")
  async list(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Query("limit") limit?: string,
  ) {
    await this.brands.findOne(user.organizationId, id);
    return this.memory.listForBrand(id, limit ? Number(limit) : 50);
  }

  @Get("brands/:id/health")
  async health(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const brand = await this.brands.findOne(user.organizationId, id);
    return this.memory.healthScore(brand);
  }

  /**
   * Default brand health (uses the org's default brand) — handy for the
   * dashboard widget.
   */
  @Get("brand-health")
  async defaultHealth(@CurrentUser() user: AuthUser) {
    const brand = await this.brands.getDefault(user.organizationId);
    const health = await this.memory.healthScore(brand);
    return { ...health, brandId: brand.id, brandName: brand.name };
  }
}
