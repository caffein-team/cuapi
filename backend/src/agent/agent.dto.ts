import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

export class GeminiKeyDto {
  @IsOptional()
  @IsString()
  @MaxLength(512)
  apiKey?: string;
}

export class GeminiSettingsDto extends GeminiKeyDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  model!: string;
}

export class ChatDto {
  @IsOptional()
  @IsInt()
  threadId?: number;

  @IsString()
  @IsNotEmpty({ message: "Pesan wajib diisi." })
  @MaxLength(2000, { message: "Pesan maksimal 2000 karakter." })
  message!: string;
}

export class CreateThreadDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;
}

export class RejectProposalDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
