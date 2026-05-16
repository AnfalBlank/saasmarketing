import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from "class-validator";

export const KNOWLEDGE_TYPES = ["pdf", "docx", "url", "text"] as const;

export class AddKnowledgeDto {
  @IsOptional() @IsString() brandId?: string;
  @IsIn(KNOWLEDGE_TYPES as unknown as string[]) type!: string;
  @IsString() @IsNotEmpty() name!: string;
  @IsOptional() @IsString() source?: string | null;
  @IsOptional() @IsString() content?: string | null;
  @IsOptional() @IsNumber() sizeBytes?: number;
}

export class AddUrlDto {
  @IsOptional() @IsString() brandId?: string;
  @IsString() @IsNotEmpty() url!: string;
}
