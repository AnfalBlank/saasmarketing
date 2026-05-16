import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from "class-validator";

export class ConnectMockDto {
  @IsString() @IsNotEmpty() handle!: string;
  @IsOptional() @IsString() platform?: string;
}

export class ConnectRealDto {
  @IsIn(["instagram", "facebook", "tiktok", "linkedin", "twitter"])
  platform!: "instagram" | "facebook" | "tiktok" | "linkedin" | "twitter";

  @IsString() @IsNotEmpty() accountId!: string;
  @IsString() @IsNotEmpty() handle!: string;
  @IsString() @IsNotEmpty() accessToken!: string;
  @IsOptional() @IsString() refreshToken?: string;
  @IsOptional() @IsNumber() expiresAt?: number;
  @IsOptional() @IsArray() scopes?: string[];
}

export class ScheduleJobDto {
  @IsString() @IsNotEmpty() contentId!: string;
  @IsString() @IsNotEmpty() socialAccountId!: string;
  @IsNumber() scheduledAt!: number;
}

export class BulkScheduleDto {
  @IsString() @IsNotEmpty() socialAccountId!: string;
  @IsOptional() @IsNumber() cadenceMinutes?: number;
  @IsOptional() @IsNumber() startAtMs?: number;
}
