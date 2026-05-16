import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "@/auth/jwt-auth.guard";
import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/types";
import {
  AiCampaignsService,
  type CampaignScheduleItem,
} from "./ai-campaigns.service";
import { CreateCampaignDto } from "./dto";

interface SerializedCampaign {
  id: string;
  organizationId: string;
  brandId: string;
  triggeredBy: string;
  goal: string;
  audience: string | null;
  durationDays: number;
  startDate: number | null;
  status: string;
  pillars: string[];
  schedule: CampaignScheduleItem[];
  generatedContentIds: string[];
  error: string | null;
  durationMs: number | null;
  createdAt: number;
}

@UseGuards(JwtAuthGuard)
@Controller("ai-campaigns")
export class AiCampaignsController {
  constructor(private readonly s: AiCampaignsService) {}

  @Get() list(
    @CurrentUser() user: AuthUser,
  ): Promise<SerializedCampaign[]> {
    return this.s.list(user.organizationId) as unknown as Promise<
      SerializedCampaign[]
    >;
  }

  @Get(":id") findOne(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
  ): Promise<SerializedCampaign | null> {
    return this.s.findOne(user.organizationId, id) as unknown as Promise<
      SerializedCampaign | null
    >;
  }

  @Post() run(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateCampaignDto,
  ): Promise<SerializedCampaign | null> {
    return this.s.run(user, dto) as unknown as Promise<
      SerializedCampaign | null
    >;
  }

  @Delete(":id") remove(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
  ) {
    return this.s.remove(user.organizationId, id);
  }
}
