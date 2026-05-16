import { Module, OnApplicationBootstrap, OnModuleDestroy } from "@nestjs/common";
import { PublishingService } from "./publishing.service";
import { PublishingController } from "./publishing.controller";
import { SocialAccountsService } from "./social-accounts.service";

@Module({
  controllers: [PublishingController],
  providers: [PublishingService, SocialAccountsService],
  exports: [PublishingService, SocialAccountsService],
})
export class PublishingModule
  implements OnApplicationBootstrap, OnModuleDestroy
{
  constructor(private readonly publishing: PublishingService) {}

  onApplicationBootstrap() {
    // Skip worker during tests
    if (process.env.NODE_ENV === "test") return;
    this.publishing.startWorker();
  }

  onModuleDestroy() {
    this.publishing.stopWorker();
  }
}
