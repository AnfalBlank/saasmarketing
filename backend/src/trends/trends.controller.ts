import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "@/auth/jwt-auth.guard";
import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/types";
import { TrendsService, type TrendPrediction } from "./trends.service";
import { PredictTrendsDto } from "./dto";

@UseGuards(JwtAuthGuard)
@Controller("trends")
export class TrendsController {
  constructor(private readonly s: TrendsService) {}

  @Post("predict")
  predict(
    @CurrentUser() user: AuthUser,
    @Body() dto: PredictTrendsDto,
  ): Promise<TrendPrediction> {
    return this.s.predict(user, dto);
  }
}
