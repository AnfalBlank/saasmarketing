import { IsBoolean, IsOptional, IsString } from "class-validator";

export class UpdateSettingsDto {
  @IsOptional() @IsString() aiProvider?: string | null;
  @IsOptional() @IsString() aiBaseUrl?: string | null;
  @IsOptional() @IsString() aiModel?: string | null;
  @IsOptional() @IsString() aiApiKey?: string | null;
  @IsOptional() @IsBoolean() notifyEmail?: boolean;
}
