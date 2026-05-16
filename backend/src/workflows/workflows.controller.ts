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
import {
  WorkflowsService,
  type WorkflowStepResult,
} from "./workflows.service";
import { CreateWorkflowDto, RunWorkflowDto, UpdateWorkflowDto } from "./dto";

@UseGuards(JwtAuthGuard)
@Controller("workflows")
export class WorkflowsController {
  constructor(private readonly s: WorkflowsService) {}

  @Get() list(@CurrentUser() user: AuthUser) {
    return this.s.list(user.organizationId);
  }

  @Get("runs") runs(
    @CurrentUser() user: AuthUser,
    @Query("limit") limit?: string,
  ) {
    return this.s.runs(user.organizationId, limit ? Number(limit) : 10);
  }

  @Get(":id") findOne(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.s.findOne(user.organizationId, id);
  }

  @Post() create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateWorkflowDto,
  ) {
    return this.s.create(user.organizationId, dto);
  }

  @Patch(":id") update(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateWorkflowDto,
  ) {
    return this.s.update(user.organizationId, id, dto);
  }

  @Post(":id/run") async run(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: RunWorkflowDto,
  ): Promise<{
    id: string;
    workflowId: string;
    workflowName: string;
    status: "success" | "failed";
    durationMs: number;
    steps: WorkflowStepResult[];
    error?: string;
  }> {
    return this.s.run(user, id, dto);
  }

  @Delete(":id") remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.s.remove(user.organizationId, id);
  }
}
