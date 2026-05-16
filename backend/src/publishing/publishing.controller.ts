import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "@/auth/jwt-auth.guard";
import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/types";
import { PublishingService } from "./publishing.service";
import { SocialAccountsService } from "./social-accounts.service";
import {
  BulkScheduleDto,
  ConnectMockDto,
  ConnectRealDto,
  ScheduleJobDto,
} from "./dto";

@UseGuards(JwtAuthGuard)
@Controller()
export class PublishingController {
  constructor(
    private readonly publishing: PublishingService,
    private readonly accounts: SocialAccountsService,
  ) {}

  /* ─────────── Social accounts ─────────── */
  @Get("social-accounts")
  listAccounts(@CurrentUser() user: AuthUser) {
    return this.accounts.list(user.organizationId);
  }

  @Post("social-accounts/connect-mock")
  connectMock(@CurrentUser() user: AuthUser, @Body() dto: ConnectMockDto) {
    return this.accounts.connectMock(user.organizationId, dto);
  }

  @Post("social-accounts/connect")
  connectReal(@CurrentUser() user: AuthUser, @Body() dto: ConnectRealDto) {
    return this.accounts.connectReal(user.organizationId, dto);
  }

  @Delete("social-accounts/:id")
  disconnect(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.accounts.disconnect(user.organizationId, id);
  }

  /* ─────────── Publish jobs ─────────── */
  @Get("publish-jobs")
  list(
    @CurrentUser() user: AuthUser,
    @Query("status") status?: string,
    @Query("limit") limit?: string,
  ) {
    return this.publishing.list(
      user.organizationId,
      status,
      limit ? Number(limit) : 100,
    );
  }

  @Post("publish-jobs")
  schedule(@CurrentUser() user: AuthUser, @Body() dto: ScheduleJobDto) {
    return this.publishing.schedule(user.organizationId, dto);
  }

  @Post("publish-jobs/bulk")
  bulk(@CurrentUser() user: AuthUser, @Body() dto: BulkScheduleDto) {
    return this.publishing.bulkScheduleApproved(
      user.organizationId,
      dto.socialAccountId,
      dto.cadenceMinutes,
      dto.startAtMs,
    );
  }

  @Post("publish-jobs/:id/cancel")
  cancel(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.publishing.cancel(user.organizationId, id);
  }

  @Post("publish-jobs/:id/retry")
  retry(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.publishing.retry(user.organizationId, id);
  }

  @Post("publish-jobs/:id/run")
  runNow(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.publishing.runNow(user.organizationId, id);
  }
}
