import { Module } from "@nestjs/common";
import { AiCampaignsService } from "./ai-campaigns.service";
import { AiCampaignsController } from "./ai-campaigns.controller";
import { BrandsModule } from "@/brands/brands.module";
import { AiModule } from "@/ai/ai.module";

@Module({
  imports: [BrandsModule, AiModule],
  controllers: [AiCampaignsController],
  providers: [AiCampaignsService],
})
export class AiCampaignsModule {}
