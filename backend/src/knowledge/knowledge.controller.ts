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
import { KnowledgeService } from "./knowledge.service";
import { AddKnowledgeDto, AddUrlDto } from "./dto";

@UseGuards(JwtAuthGuard)
@Controller("knowledge")
export class KnowledgeController {
  constructor(private readonly s: KnowledgeService) {}

  @Get() list(
    @CurrentUser() user: AuthUser,
    @Query("brandId") brandId?: string,
  ) {
    return this.s.list(user.organizationId, brandId);
  }

  @Post() create(@CurrentUser() user: AuthUser, @Body() dto: AddKnowledgeDto) {
    return this.s.create(user.organizationId, dto);
  }

  @Post("url") addUrl(@CurrentUser() user: AuthUser, @Body() dto: AddUrlDto) {
    return this.s.addUrl(user.organizationId, dto);
  }

  @Delete(":id") remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.s.remove(user.organizationId, id);
  }
}
