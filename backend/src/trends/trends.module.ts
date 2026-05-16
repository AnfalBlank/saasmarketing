import { Module } from "@nestjs/common";
import { TrendsService } from "./trends.service";
import { TrendsController } from "./trends.controller";
import { BrandsModule } from "@/brands/brands.module";
import { SettingsModule } from "@/settings/settings.module";

@Module({
  imports: [BrandsModule, SettingsModule],
  controllers: [TrendsController],
  providers: [TrendsService],
})
export class TrendsModule {}
