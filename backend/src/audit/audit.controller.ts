import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "@/auth/jwt-auth.guard";
import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/types";
import { AuditService } from "./audit.service";

@UseGuards(JwtAuthGuard)
@Controller("audit")
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query("limit") limit?: string) {
    return this.audit.list(
      user.organizationId,
      limit ? Number(limit) : 100,
    );
  }
}
