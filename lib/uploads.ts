import path from 'path';
import crypto from 'crypto';
import { mkdir, writeFile } from 'fs/promises';

/**
 * Lokasi penyimpanan file unggahan. Di hosting dengan disk sementara (Railway, dsb.)
 * arahkan UPLOAD_DIR ke folder volume permanen, misalnya /data/uploads.
 */
export const UPLOAD_ROOT = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(process.cwd(), 'public', 'uploads');

export type UploadKind = 'references' | 'products';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

type Ext = 'jpg' | 'png' | 'webp';
const MIME_TO_EXT: Record<string, Ext> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const EXT_TO_MIME: Record<Ext, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/** Baca tanda pengenal (magic bytes) agar file yang hanya "berpura-pura" gambar ditolak. */
export function sniffImageExt(buf: Buffer): Ext | null {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 12 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

export const FILE_NAME_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

/** Hanya URL hasil unggahan kita yang boleh disimpan sebagai foto referensi. */
export function isReferenceImageUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.startsWith('/api/files/references/') &&
    FILE_NAME_RE.test(value.slice('/api/files/references/'.length))
  );
}

export async function saveImageUpload(
  file: File,
  kind: UploadKind
): Promise<{ url: string } | { error: string; status: number }> {
  if (!MIME_TO_EXT[file.type]) {
    return { error: 'Format gambar harus JPG, PNG, atau WEBP.', status: 400 };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { error: 'Ukuran gambar maksimal 5 MB.', status: 400 };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = sniffImageExt(buffer);
  if (!ext) {
    return { error: 'File bukan gambar yang valid.', status: 400 };
  }

  const dir = path.join(UPLOAD_ROOT, kind);
  await mkdir(dir, { recursive: true });
  const name = `${crypto.randomUUID()}.${ext}`;
  await writeFile(path.join(dir, name), buffer);

  return { url: `/api/files/${kind}/${name}` };
}
