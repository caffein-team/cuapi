import { IsArray, IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class InviteDto {
  @IsEmail({}, { message: "Format email tidak valid." })
  email!: string;

  @IsInt({ message: "Pilih peran anggota." })
  roleId!: number;
}

export class TokenDto {
  @IsString()
  @MaxLength(100)
  token!: string;
}

export class AcceptDto extends TokenDto {
  @IsString()
  @IsNotEmpty({ message: "Nama wajib diisi." })
  @MaxLength(100)
  name!: string;

  @IsString()
  @MinLength(8, { message: "Kata sandi minimal 8 karakter." })
  @MaxLength(100)
  password!: string;
}

export class UpdateStaffDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsInt()
  roleId?: number | null;

  @IsOptional()
  @IsIn(["active", "suspended"], { message: "Status harus active atau suspended." })
  status?: "active" | "suspended";
}

export class CreateRoleDto {
  @IsString()
  @IsNotEmpty({ message: "Nama peran wajib diisi." })
  @MaxLength(60)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @IsArray()
  @IsString({ each: true })
  permissions!: string[];
}

export class UpdateRoleDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];
}

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  companyName?: string;
}
