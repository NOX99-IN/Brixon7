import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

const STORAGE_ROOT = path.join(process.cwd(), "storage");
const PUBLIC_DIR = path.join(STORAGE_ROOT, "public");
const PRIVATE_DIR = path.join(STORAGE_ROOT, "private");

function getSigningSecret(): string {
  const secret = process.env.DOWNLOAD_TOKEN_SECRET || process.env.APP_SECRET || process.env.DATABASE_URL;
  if (!secret) {
    throw new Error("Server signing secret is not configured");
  }
  return crypto.createHash("sha256").update(`brixon7-signing:${secret}`).digest("hex");
}

export async function ensureStorageDirs() {
  await fs.mkdir(PUBLIC_DIR, { recursive: true });
  await fs.mkdir(PRIVATE_DIR, { recursive: true });
}

export function sanitizeFileName(originalName: string): string {
  const base = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 120) || "file.bin";
}

export async function saveUploadedFile(
  file: File,
  visibility: "public" | "private",
  subFolder = "general"
): Promise<{
  fileName: string;
  filePath: string;
  publicUrl?: string;
  fileSizeBytes: number;
  mimeType: string;
}> {
  await ensureStorageDirs();
  const safeSub = subFolder.replace(/[^a-zA-Z0-9_-]/g, "") || "general";
  const safeName = sanitizeFileName(file.name);
  const uniquePrefix = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
  const storedName = `${uniquePrefix}-${safeName}`;
  const baseDir = visibility === "public" ? PUBLIC_DIR : PRIVATE_DIR;
  const targetDir = path.join(/*turbopackIgnore: true*/ baseDir, safeSub);
  await fs.mkdir(targetDir, { recursive: true });

  const fullPath = path.join(/*turbopackIgnore: true*/ targetDir, storedName);
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  await fs.writeFile(fullPath, buffer);

  const relativePath = `${safeSub}/${storedName}`;
  return {
    fileName: safeName,
    filePath: relativePath,
    publicUrl: visibility === "public" ? `/api/files/public/${relativePath}` : undefined,
    fileSizeBytes: buffer.length,
    mimeType: file.type || "application/octet-stream",
  };
}

export function resolvePrivateFilePath(relativePath: string): string {
  const normalized = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, "");
  const resolved = path.resolve(PRIVATE_DIR, normalized);
  if (!resolved.startsWith(path.resolve(PRIVATE_DIR))) {
    throw new Error("Invalid file path");
  }
  return resolved;
}

export function resolvePublicFilePath(relativePath: string): string {
  const normalized = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, "");
  const resolved = path.resolve(PUBLIC_DIR, normalized);
  if (!resolved.startsWith(path.resolve(PUBLIC_DIR))) {
    throw new Error("Invalid file path");
  }
  return resolved;
}

export interface DownloadTokenPayload {
  userId: string;
  orderId: string;
  fileId: string;
  exp: number;
}

export function createSignedDownloadToken(
  payload: Omit<DownloadTokenPayload, "exp">,
  ttlSeconds = 900 // 15 minutes secure time-limited download link
): string {
  const fullPayload: DownloadTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySignedDownloadToken(token: string): DownloadTokenPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expected = crypto
      .createHmac("sha256", getSigningSecret())
      .update(encoded)
      .digest("base64url");

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as DownloadTokenPayload;

    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
