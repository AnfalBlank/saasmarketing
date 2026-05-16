import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "@/auth/jwt-auth.guard";
import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/types";
import { AiService } from "./ai.service";
import { GenerateDto } from "./dto";

@UseGuards(JwtAuthGuard)
@Controller()
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post("ai/generate")
  generate(@CurrentUser() user: AuthUser, @Body() dto: GenerateDto) {
    return this.ai.generate(user, dto);
  }

  @Get("ai/history")
  history(
    @CurrentUser() user: AuthUser,
    @Query("limit") limit?: string,
  ) {
    return this.ai.history(user.organizationId, limit ? Number(limit) : 25);
  }

  @Get("ai/usage")
  usage(@CurrentUser() user: AuthUser) {
    return this.ai.usage(user.organizationId);
  }
}
