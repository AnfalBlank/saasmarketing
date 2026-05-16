import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from "class-validator";

export const ROLES = [
  "owner",
  "admin",
  "editor",
  "reviewer",
  "viewer",
] as const;

export class InviteMemberDto {
  @IsEmail() email!: string;
  @IsString() @IsNotEmpty() fullName!: string;
  @IsIn(ROLES as unknown as string[]) role!: string;
  @IsString() @MinLength(8) password!: string;
}

export class UpdateMemberDto {
  @IsOptional() @IsString() fullName?: string;
  @IsOptional() @IsIn(ROLES as unknown as string[]) role?: string;
}
