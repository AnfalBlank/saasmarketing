import { Body, Controller, Get, Patch, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "@/auth/jwt-auth.guard";
import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/types";
import { SettingsService } from "./settings.service";
import { UpdateSettingsDto } from "./dto";

@UseGuards(JwtAuthGuard)
@Controller("settings")
export class SettingsController {
  constructor(private readonly s: SettingsService) {}

  @Get() get(@CurrentUser() user: AuthUser) {
    return this.s.get(user.organizationId);
  }

  @Patch() update(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateSettingsDto,
  ) {
    return this.s.upsert(user.organizationId, dto);
  }
}
