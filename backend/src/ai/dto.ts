import {
  IsIn,
  IsOptional,
  IsString,
  IsNotEmpty,
} from "class-validator";

export const TOOLS = [
  "caption",
  "ideas",
  "script",
  "seo",
  "landing",
  "carousel",
] as const;
export type Tool = (typeof TOOLS)[number];

export const PLATFORMS = [
  "instagram",
  "tiktok",
  "facebook",
  "linkedin",
  "threads",
  "twitter",
  "web",
] as const;
export type Platform = (typeof PLATFORMS)[number];

export class GenerateDto {
  @IsIn(TOOLS as unknown as string[])
  tool!: Tool;

  @IsOptional()
  @IsString()
  brandId?: string;

  @IsOptional()
  @IsIn(PLATFORMS as unknown as string[])
  platform?: Platform;

  @IsOptional()
  @IsString()
  goal?: string;

  @IsOptional()
  @IsString()
  tone?: string;

  @IsOptional()
  @IsString()
  cta?: string;

  @IsString()
  @IsNotEmpty()
  topic!: string;

  @IsOptional()
  @IsString()
  brief?: string;

  @IsOptional()
  @IsString()
  audience?: string;

  @IsOptional()
  @IsString()
  duration?: string;

  @IsOptional()
  @IsString()
  count?: string;

  @IsOptional()
  @IsString()
  format?: string;
}
