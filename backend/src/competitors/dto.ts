import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from "class-validator";

export class AddCompetitorDto {
  @IsString() @IsNotEmpty() handle!: string;
  @IsOptional() @IsString() url?: string;
  @IsOptional() @IsNumber() followers?: number;
  @IsOptional() @IsNumber() growthPct?: number;
}

export class UpdateCompetitorDto {
  @IsOptional() @IsString() handle?: string;
  @IsOptional() @IsString() url?: string;
  @IsOptional() @IsNumber() followers?: number;
  @IsOptional() @IsNumber() growthPct?: number;
}
