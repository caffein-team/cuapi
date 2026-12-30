import { IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from "class-validator";

export class CreateReportDto {
  @IsOptional()
  @IsString()
  @MaxLength(140)
  title?: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: "periodStart harus berformat YYYY-MM-DD." })
  @IsNotEmpty()
  periodStart!: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: "periodEnd harus berformat YYYY-MM-DD." })
  @IsNotEmpty()
  periodEnd!: string;

  @IsOptional()
  @IsIn(["meta", "google", "tiktok"])
  platform?: "meta" | "google" | "tiktok";

  @IsOptional()
  @IsString()
  @MaxLength(40)
  type?: string;
}
