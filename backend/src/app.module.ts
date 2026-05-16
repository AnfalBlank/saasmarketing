import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { DbModule } from "./db/db.module";
import { AuthModule } from "./auth/auth.module";
import { BrandsModule } from "./brands/brands.module";
import { AiModule } from "./ai/ai.module";
import { ContentsModule } from "./contents/contents.module";
import { CampaignsModule } from "./campaigns/campaigns.module";
import { KnowledgeModule } from "./knowledge/knowledge.module";
import { CompetitorsModule } from "./competitors/competitors.module";
import { WorkflowsModule } from "./workflows/workflows.module";
import { ImagesModule } from "./images/images.module";
import { TeamModule } from "./team/team.module";
import { AnalyticsModule } from "./analytics/analytics.module";
import { MemoryModule } from "./memory/memory.module";
import { AuditModule } from "./audit/audit.module";
import { SettingsModule } from "./settings/settings.module";
import { PublishingModule } from "./publishing/publishing.module";
import { AiCampaignsModule } from "./ai-campaigns/ai-campaigns.module";
import { TrendsModule } from "./trends/trends.module";
import { HealthController } from "./health.controller";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      { name: "short", ttl: 1000, limit: 10 }, // 10 req/sec
      { name: "long", ttl: 60_000, limit: 200 }, // 200 req/min
    ]),
    DbModule,
    MemoryModule,
    AuditModule,
    SettingsModule,
    AuthModule,
    BrandsModule,
    ContentsModule,
    CampaignsModule,
    KnowledgeModule,
    CompetitorsModule,
    WorkflowsModule,
    ImagesModule,
    TeamModule,
    AnalyticsModule,
    PublishingModule,
    AiCampaignsModule,
    TrendsModule,
    AiModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
