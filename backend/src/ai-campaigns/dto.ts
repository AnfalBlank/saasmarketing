import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from "class-validator";

export class CreateCampaignDto {
  @IsString() @IsNotEmpty() goal!: string;
  @IsOptional() @IsString() audience?: string;
  @IsOptional() @IsNumber() durationDays?: number;
  @IsOptional() @IsNumber() maxContent?: number;
  @IsOptional() @IsString() brandId?: string;
  @IsOptional() @IsNumber() startDate?: number;
  @IsOptional() @IsIn(["instagram", "tiktok", "facebook", "linkedin"])
  platform?: string;
}
