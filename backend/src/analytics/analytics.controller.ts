import { Controller, Get, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "@/auth/jwt-auth.guard";
import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/types";
import { AnalyticsService } from "./analytics.service";

@UseGuards(JwtAuthGuard)
@Controller("analytics")
export class AnalyticsController {
  constructor(private readonly s: AnalyticsService) {}

  @Get("overview") overview(@CurrentUser() user: AuthUser) {
    return this.s.overview(user.organizationId);
  }

  @Get("trend") trend(@CurrentUser() user: AuthUser) {
    return this.s.trend(user.organizationId);
  }

  @Get("advanced") advanced(@CurrentUser() user: AuthUser) {
    return this.s.advanced(user.organizationId);
  }
}
