import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "@/auth/jwt-auth.guard";
import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/types";
import { TeamService } from "./team.service";
import { InviteMemberDto, UpdateMemberDto } from "./dto";

@UseGuards(JwtAuthGuard)
@Controller("team")
export class TeamController {
  constructor(private readonly s: TeamService) {}

  @Get() list(@CurrentUser() user: AuthUser) {
    return this.s.list(user.organizationId);
  }

  @Post("invite") invite(
    @CurrentUser() user: AuthUser,
    @Body() dto: InviteMemberDto,
  ) {
    return this.s.invite(user.organizationId, user.role, dto);
  }

  @Patch(":id") update(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateMemberDto,
  ) {
    return this.s.update(user.organizationId, user.role, id, dto);
  }

  @Delete(":id") remove(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
  ) {
    return this.s.remove(user.organizationId, user.role, user.userId, id);
  }
}
