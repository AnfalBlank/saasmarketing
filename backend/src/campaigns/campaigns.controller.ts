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
import { CampaignsService } from "./campaigns.service";
import { CreateCampaignDto, UpdateCampaignDto } from "./dto";

@UseGuards(JwtAuthGuard)
@Controller("campaigns")
export class CampaignsController {
  constructor(private readonly s: CampaignsService) {}

  @Get() list(@CurrentUser() user: AuthUser) {
    return this.s.list(user.organizationId);
  }

  @Get(":id") findOne(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.s.findOne(user.organizationId, id);
  }

  @Post() create(@CurrentUser() user: AuthUser, @Body() dto: CreateCampaignDto) {
    return this.s.create(user.organizationId, dto);
  }

  @Patch(":id") update(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateCampaignDto,
  ) {
    return this.s.update(user.organizationId, id, dto);
  }

  @Delete(":id") remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.s.remove(user.organizationId, id);
  }
}
