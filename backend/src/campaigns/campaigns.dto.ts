import { IsIn, IsNumber, IsOptional, Min } from "class-validator";

export class UpdateCampaignDto {
  @IsOptional()
  @IsIn(["ACTIVE", "PAUSED"], { message: "Status harus ACTIVE atau PAUSED." })
  status?: "ACTIVE" | "PAUSED";

  @IsOptional()
  @IsNumber({}, { message: "Anggaran harian harus berupa angka." })
  @Min(10_000, { message: "Anggaran harian minimal Rp10.000." })
  dailyBudget?: number;
}
