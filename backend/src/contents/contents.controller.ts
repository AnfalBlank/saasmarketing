import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "@/auth/jwt-auth.guard";
import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/types";
import { ContentsService } from "./contents.service";
import {
  AddCommentDto,
  BulkActionDto,
  CreateContentDto,
  RescheduleDto,
  TransitionDto,
  UpdateContentDto,
} from "./dto";

@UseGuards(JwtAuthGuard)
@Controller("contents")
export class ContentsController {
  constructor(private readonly contents: ContentsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query("status") status?: string,
    @Query("limit") limit?: string,
  ) {
    return this.contents.list(user.organizationId, {
      status,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get("stats")
  stats(@CurrentUser() user: AuthUser) {
    return this.contents.stats(user.organizationId);
  }

  @Get("upcoming")
  upcoming(@CurrentUser() user: AuthUser, @Query("limit") limit?: string) {
    return this.contents.upcoming(
      user.organizationId,
      limit ? Number(limit) : 5,
    );
  }

  @Post("bulk")
  bulk(@CurrentUser() user: AuthUser, @Body() dto: BulkActionDto) {
    return this.contents.bulk(user.organizationId, user.userId, dto);
  }

  @Get(":id")
  findOne(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.contents.findOne(user.organizationId, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateContentDto) {
    return this.contents.create(user, dto);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateContentDto,
  ) {
    return this.contents.update(user.organizationId, user.userId, id, dto);
  }

  @Patch(":id/status")
  transition(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: TransitionDto,
  ) {
    return this.contents.transition(
      user.organizationId,
      user.userId,
      id,
      dto.status,
      dto.note,
    );
  }

  @Patch(":id/schedule")
  reschedule(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: RescheduleDto,
  ) {
    return this.contents.reschedule(
      user.organizationId,
      user.userId,
      id,
      dto,
    );
  }

  @Get(":id/comments")
  comments(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.contents.listComments(user.organizationId, id);
  }

  @Post(":id/comments")
  addComment(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: AddCommentDto,
  ) {
    return this.contents.addComment(
      user.organizationId,
      user.userId,
      id,
      dto,
    );
  }

  @Delete(":id/comments/:commentId")
  deleteComment(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Param("commentId") commentId: string,
  ) {
    return this.contents.deleteComment(
      user.organizationId,
      user.userId,
      id,
      commentId,
    );
  }

  @Get(":id/activity")
  activity(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.contents.listActivity(user.organizationId, id);
  }

  @Delete(":id")
  remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.contents.remove(user.organizationId, id);
  }
}
