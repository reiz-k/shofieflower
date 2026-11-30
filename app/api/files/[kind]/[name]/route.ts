import { NextResponse } from 'next/server';
import path from 'path';
import { readFile } from 'fs/promises';
import { EXT_TO_MIME, FILE_NAME_RE, UPLOAD_ROOT } from '@/lib/uploads';

// Menyajikan file unggahan dari UPLOAD_ROOT (berfungsi juga di production dan di volume hosting).
// Nama file berupa UUID acak, jadi tidak bisa ditebak.
export async function GET(_req: Request, context: { params: Promise<{ kind: string; name: string }> }) {
  const { kind, name } = await context.params;

  if ((kind !== 'references' && kind !== 'products') || !FILE_NAME_RE.test(name)) {
    return NextResponse.json({ error: 'File tidak ditemukan.' }, { status: 404 });
  }

  try {
    const data = await readFile(path.join(UPLOAD_ROOT, kind, name));
    const ext = name.split('.').pop() as 'jpg' | 'png' | 'webp';
    return new NextResponse(new Uint8Array(data), {
      headers: {
        'Content-Type': EXT_TO_MIME[ext],
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json({ error: 'File tidak ditemukan.' }, { status: 404 });
  }
}
