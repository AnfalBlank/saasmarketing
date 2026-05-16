import { Module } from "@nestjs/common";
import { CompetitorsService } from "./competitors.service";
import { CompetitorsController } from "./competitors.controller";
import { SettingsModule } from "@/settings/settings.module";

@Module({
  imports: [SettingsModule],
  controllers: [CompetitorsController],
  providers: [CompetitorsService],
})
export class CompetitorsModule {}
