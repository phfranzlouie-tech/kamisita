import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { MAX_UPLOAD_BYTES } from "./constants";

const ALLOWED = new Set(["png", "jpeg", "webp", "gif"]);

/** Validates by decoding the real image bytes (not the client-claimed type), strips metadata, stores it. */
export async function storeImage(file: File, folder: string, opts: { maxDim?: number } = {}) {
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Image is too large (max 5 MB).");
  const buf = Buffer.from(await file.arrayBuffer());
  let meta;
  try { meta = await sharp(buf).metadata(); } catch { throw new Error("That file is not a valid image."); }
  if (!meta.format || !ALLOWED.has(meta.format)) throw new Error("Use a PNG, JPG or WebP image.");
  const maxDim = opts.maxDim ?? 2400;
  const png = await sharp(buf).rotate().resize({ width: maxDim, height: maxDim, fit: "inside", withoutEnlargement: true }).png().toBuffer();
  return storeBuffer(png, folder);
}
export async function storeBuffer(buf: Buffer, folder: string, ext = "png", contentType = "image/png") {
  const blob = await put(`${folder}/${randomUUID()}.${ext}`, buf, { access: "public", contentType, addRandomSuffix: false });
  return blob.url;
}
