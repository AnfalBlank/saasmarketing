import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  ArrayNotEmpty,
} from "class-validator";

export const STATUSES = [
  "draft",
  "review",
  "revision",
  "approved",
  "published",
] as const;
export type ContentStatus = (typeof STATUSES)[number];

export class CreateContentDto {
  @IsString() @IsNotEmpty() type!: string;
  @IsOptional() @IsString() platform?: string;
  @IsString() @IsNotEmpty() title!: string;
  @IsString() @IsNotEmpty() body!: string;
  @IsOptional() @IsArray() hashtags?: string[];
  @IsOptional() @IsString() brandId?: string;
  @IsOptional() @IsString() campaignId?: string;
  @IsOptional() @IsIn(STATUSES as unknown as string[]) status?: ContentStatus;
  @IsOptional() scheduledAt?: number;
}

export class UpdateContentDto {
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() body?: string;
  @IsOptional() @IsArray() hashtags?: string[];
  @IsOptional() @IsString() platform?: string;
  @IsOptional() @IsIn(STATUSES as unknown as string[]) status?: ContentStatus;
  @IsOptional() scheduledAt?: number | null;
}

export class TransitionDto {
  @IsIn(STATUSES as unknown as string[])
  status!: ContentStatus;

  @IsOptional() @IsString() note?: string;
}

export class RescheduleDto {
  @IsOptional() scheduledAt?: number | null;
}

export class AddCommentDto {
  @IsString() @IsNotEmpty() body!: string;
}

export class BulkActionDto {
  @IsArray() @ArrayNotEmpty() ids!: string[];

  @IsIn(["transition", "delete"])
  action!: "transition" | "delete";

  @IsOptional() @IsIn(STATUSES as unknown as string[]) status?: ContentStatus;
}
