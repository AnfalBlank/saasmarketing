import { IsIn, IsOptional, IsString } from "class-validator";

export class PredictTrendsDto {
  @IsOptional() @IsString() niche?: string;
  @IsOptional() @IsString() brandId?: string;
  @IsOptional() @IsIn(["1w", "1m", "3m"]) horizon?: "1w" | "1m" | "3m";
}
