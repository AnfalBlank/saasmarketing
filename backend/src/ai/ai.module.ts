import { Module } from "@nestjs/common";
import { AiService } from "./ai.service";
import { AiController } from "./ai.controller";
import { BrandsModule } from "@/brands/brands.module";
import { SettingsModule } from "@/settings/settings.module";

@Module({
  imports: [BrandsModule, SettingsModule],
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}
