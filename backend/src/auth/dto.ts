import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class RegisterDto {
  @IsString()
  @IsNotEmpty({ message: "Nama lengkap wajib diisi." })
  @MaxLength(100)
  name!: string;

  @IsEmail({}, { message: "Format email tidak valid." })
  email!: string;

  @IsString()
  @MinLength(8, { message: "Kata sandi minimal 8 karakter." })
  @MaxLength(100)
  password!: string;

  @IsString()
  @IsNotEmpty({ message: "Nama perusahaan wajib diisi." })
  @MaxLength(120)
  companyName!: string;
}

export class VerifyOtpDto {
  @IsEmail({}, { message: "Format email tidak valid." })
  email!: string;

  @IsString()
  @MinLength(6, { message: "Kode OTP harus 6 digit." })
  @MaxLength(6, { message: "Kode OTP harus 6 digit." })
  code!: string;
}

export class ResendOtpDto {
  @IsEmail({}, { message: "Format email tidak valid." })
  email!: string;
}

export class LoginDto {
  @IsEmail({}, { message: "Format email tidak valid." })
  email!: string;

  @IsString()
  @IsNotEmpty({ message: "Kata sandi wajib diisi." })
  password!: string;
}

export class GoogleAuthDto {
  @IsString()
  @IsNotEmpty()
  credential!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  companyName?: string;
}

export class ChangePasswordDto {
  @IsOptional()
  @IsString()
  currentPassword?: string;

  @IsString()
  @MinLength(8, { message: "Kata sandi baru minimal 8 karakter." })
  @MaxLength(100)
  newPassword!: string;
}
