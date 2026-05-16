import { IsIn, IsNotEmpty, IsOptional, IsString } from "class-validator";

export const CAMPAIGN_STATUS = ["draft", "active", "done"] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUS)[number];

export class CreateCampaignDto {
  @IsString() @IsNotEmpty() name!: string;
  @IsOptional() @IsString() brandId?: string;
  @IsOptional() @IsString() objective?: string;
  @IsOptional() startDate?: number;
  @IsOptional() endDate?: number;
  @IsOptional() @IsIn(CAMPAIGN_STATUS as unknown as string[]) status?: CampaignStatus;
}

export class UpdateCampaignDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() objective?: string;
  @IsOptional() startDate?: number | null;
  @IsOptional() endDate?: number | null;
  @IsOptional() @IsIn(CAMPAIGN_STATUS as unknown as string[]) status?: CampaignStatus;
}
