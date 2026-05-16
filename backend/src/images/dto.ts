import { IsIn, IsNotEmpty, IsOptional, IsString } from "class-validator";

export const ASPECTS = ["1:1", "4:5", "9:16", "16:9"] as const;

export class GenerateImageDto {
  @IsString() @IsNotEmpty() prompt!: string;
  @IsOptional() @IsString() brief?: string;
  @IsOptional() @IsIn(ASPECTS as unknown as string[]) aspect?: string;
  @IsOptional() @IsString() style?: string;
  @IsOptional() @IsString() brandId?: string;
}
