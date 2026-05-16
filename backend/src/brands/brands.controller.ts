import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "@/auth/jwt-auth.guard";
import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/types";
import { BrandsService } from "./brands.service";
import { CreateBrandDto, UpdateBrandDto } from "./dto";

@UseGuards(JwtAuthGuard)
@Controller("brands")
export class BrandsController {
  constructor(private readonly brands: BrandsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.brands.listForOrg(user.organizationId);
  }

  @Get(":id")
  findOne(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.brands.findOne(user.organizationId, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateBrandDto) {
    return this.brands.create(user.organizationId, dto);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateBrandDto,
  ) {
    return this.brands.update(user.organizationId, id, dto);
  }

  @Post(":id/logo")
  uploadLogo(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() body: { dataUrl: string; variant?: "light" | "dark" },
  ) {
    return this.brands.update(user.organizationId, id, {
      [body.variant === "dark" ? "logoDarkUrl" : "logoUrl"]: body.dataUrl,
    } as never);
  }

  @Delete(":id")
  remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.brands.remove(user.organizationId, id);
  }
}
