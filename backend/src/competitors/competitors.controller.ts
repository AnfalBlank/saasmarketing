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
import { CompetitorsService } from "./competitors.service";
import { AddCompetitorDto, UpdateCompetitorDto } from "./dto";

@UseGuards(JwtAuthGuard)
@Controller("competitors")
export class CompetitorsController {
  constructor(private readonly s: CompetitorsService) {}

  @Get() list(@CurrentUser() user: AuthUser) {
    return this.s.list(user.organizationId);
  }

  @Get(":id") findOne(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.s.findOne(user.organizationId, id);
  }

  @Post() add(@CurrentUser() user: AuthUser, @Body() dto: AddCompetitorDto) {
    return this.s.add(user.organizationId, dto);
  }

  @Patch(":id") update(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateCompetitorDto,
  ) {
    return this.s.update(user.organizationId, id, dto);
  }

  @Post(":id/analyze") analyze(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
  ) {
    return this.s.analyze(user.organizationId, id);
  }

  @Delete(":id") remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.s.remove(user.organizationId, id);
  }
}
