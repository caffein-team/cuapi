import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

export const PLATFORMS = ["meta", "google", "tiktok"] as const;

export class CreateAccountDto {
  @IsIn(PLATFORMS, { message: "Platform harus meta, google, atau tiktok." })
  platform!: "meta" | "google" | "tiktok";

  @IsString()
  @IsNotEmpty({ message: "Nama akun wajib diisi." })
  @MaxLength(120)
  name!: string;

  @IsString()
  @IsNotEmpty({ message: "ID akun iklan (external account id) wajib diisi." })
  @MaxLength(120)
  externalAccountId!: string;

  @IsOptional()
  @IsString()
  accessToken?: string;

  @IsOptional()
  @IsString()
  refreshToken?: string;

  @IsOptional()
  @IsString()
  tokenExpiresAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  timezone?: string;
}

export class UpdateAccountDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  externalAccountId?: string;

  @IsOptional()
  @IsString()
  accessToken?: string;

  @IsOptional()
  @IsString()
  refreshToken?: string;

  @IsOptional()
  @IsString()
  tokenExpiresAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  timezone?: string;

  @IsOptional()
  @IsIn(["active", "disconnected"])
  status?: "active" | "disconnected";
}

export class SyncAccountDto {
  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;
}
