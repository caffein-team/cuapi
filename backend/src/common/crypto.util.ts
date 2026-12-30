import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual, createCipheriv, createDecipheriv } from "node:crypto";

const secret = () => process.env.JWT_SECRET || "cuapi-development-secret-change-me";

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${derived.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string | null): boolean {
  if (!stored) return false;
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function hashOtp(code: string, email: string): string {
  return createHash("sha256").update(`${code}:${email.toLowerCase()}:${secret()}`).digest("hex");
}

function encryptionKey(): Buffer {
  return createHash("sha256").update(process.env.TOKEN_ENCRYPTION_KEY || secret()).digest();
}

/** Enkripsi token akses platform (AES-256-GCM) agar tidak tersimpan sebagai teks biasa. */
export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc.v1.${iv.toString("base64")}.${tag.toString("base64")}.${encrypted.toString("base64")}`;
}

export function decryptSecret(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const [version, scheme, ivB64, tagB64, dataB64] = value.split(".");
    if (version !== "enc" || !ivB64 || !tagB64 || !dataB64) return value;
    void scheme;
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivB64, "base64"), { authTagLength: 16 });
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(dataB64, "base64")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export function maskSecret(value: string | null | undefined): string | null {
  const plain = decryptSecret(value);
  if (!plain) return null;
  if (plain.length <= 8) return "••••••••";
  return `${plain.slice(0, 4)}••••••${plain.slice(-4)}`;
}

export function generateOtp(): string {
  return String(randomInt(100000, 1000000));
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 40);
  return `${base || "tenant"}-${randomBytes(3).toString("hex")}`;
}
