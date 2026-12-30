import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  Header,
  NotFoundException,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { CurrentUser, type AuthUser } from "../common/decorators";
import { nowIso } from "../common/dates";
import { DbService } from "../db/db.service";
import { users } from "../db/schema";

const storage = () => resolve(process.env.AVATAR_DIR || "storage/avatars");
const valid = /^[a-f0-9-]{36}\.webp$/;
export async function removeAvatar(file: string | null) {
  if (file && valid.test(file)) await rm(join(storage(), file), { force: true });
}

@Controller("profile/avatar")
export class AvatarController {
  constructor(private readonly store: DbService) {}

  @Get(":file")
  @Header("Cache-Control", "private, no-store")
  async get(@CurrentUser() user: AuthUser, @Param("file") file: string) {
    const owner =
      valid.test(file) &&
      this.store.db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.tenantId, user.tenantId), eq(users.avatarUrl, file)))
        .get();
    if (!owner || (owner.id !== user.id && !user.isTenantAdmin && !user.permissions.includes("team:manage")))
      throw new NotFoundException();
    const buffer = await readFile(join(storage(), file)).catch(() => {
      throw new NotFoundException();
    });
    return { src: `data:image/webp;base64,${buffer.toString("base64")}` };
  }

  @Post()
  @UseInterceptors(FileInterceptor("avatar", { limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 0 } }))
  async upload(@CurrentUser() user: AuthUser, @UploadedFile() file?: { buffer: Buffer }) {
    let bytes: Buffer;
    try {
      if (!file?.buffer.length) throw new Error();
      const image = sharp(file.buffer, { limitInputPixels: 16000000 });
      const info = await image.metadata();
      if (!["jpeg", "png", "webp"].includes(info.format) || (info.pages ?? 1) > 1) throw new Error();
      bytes = await image.rotate().resize(512, 512).webp({ quality: 88 }).toBuffer();
    } catch {
      throw new BadRequestException({ pesan: "Pilih gambar JPG, PNG atau WebP yang valid." });
    }
    const key = `${randomUUID()}.webp`;
    await mkdir(storage(), { recursive: true });
    await writeFile(join(storage(), key), bytes, { flag: "wx" });
    return this.replace(user, key);
  }

  @Delete()
  clear(@CurrentUser() user: AuthUser) {
    return this.replace(user, null);
  }

  private async replace(user: AuthUser, avatarUrl: string | null) {
    const db = this.store.db;
    const where = and(eq(users.id, user.id), eq(users.tenantId, user.tenantId));
    const old = db.select({ file: users.avatarUrl }).from(users).where(where).get();
    if (!old) {
      await removeAvatar(avatarUrl);
      throw new NotFoundException();
    }
    db.update(users).set({ avatarUrl, updatedAt: nowIso() }).where(where).run();
    await removeAvatar(old.file);
    return { avatarUrl };
  }
}
