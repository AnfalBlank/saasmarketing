import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
} from "class-validator";

export const STEP_TYPES = [
  "strategist",
  "copywriter",
  "seo",
  "reviewer",
  "publish",
] as const;

export interface WorkflowStep {
  type: (typeof STEP_TYPES)[number];
  config?: Record<string, unknown>;
}

export class CreateWorkflowDto {
  @IsString() @IsNotEmpty() name!: string;
  @IsOptional() @IsString() description?: string;
  @IsArray() steps!: WorkflowStep[];
}

export class UpdateWorkflowDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsArray() steps?: WorkflowStep[];
  @IsOptional() isActive?: boolean;
}

export class RunWorkflowDto {
  @IsOptional() @IsString() topic?: string;
  @IsOptional() @IsString() platform?: string;
  @IsOptional() @IsString() goal?: string;
}
