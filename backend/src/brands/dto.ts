import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
} from "class-validator";

export class CreateBrandDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  industry?: string;

  @IsOptional()
  @IsString()
  targetAudience?: string;

  @IsOptional()
  @IsString()
  toneOfVoice?: string;

  @IsOptional()
  @IsString()
  ctaStyle?: string;

  @IsOptional()
  @IsString()
  writingStyle?: string;

  @IsOptional()
  @IsArray()
  forbiddenWords?: string[];

  @IsOptional()
  @IsArray()
  preferredHashtags?: string[];

  @IsOptional()
  @IsArray()
  brandColors?: { name: string; hex: string }[];

  @IsOptional()
  @IsArray()
  rules?: string[];

  @IsOptional()
  @IsString()
  logoUrl?: string | null;

  @IsOptional()
  @IsString()
  logoDarkUrl?: string | null;
}

export class UpdateBrandDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  industry?: string;

  @IsOptional()
  @IsString()
  targetAudience?: string;

  @IsOptional()
  @IsString()
  toneOfVoice?: string;

  @IsOptional()
  @IsString()
  ctaStyle?: string;

  @IsOptional()
  @IsString()
  writingStyle?: string;

  @IsOptional()
  @IsArray()
  forbiddenWords?: string[];

  @IsOptional()
  @IsArray()
  preferredHashtags?: string[];

  @IsOptional()
  @IsArray()
  brandColors?: { name: string; hex: string }[];

  @IsOptional()
  @IsArray()
  rules?: string[];

  @IsOptional()
  @IsString()
  logoUrl?: string | null;

  @IsOptional()
  @IsString()
  logoDarkUrl?: string | null;
}
