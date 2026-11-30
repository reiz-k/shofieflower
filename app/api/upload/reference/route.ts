import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { saveImageUpload } from '@/lib/uploads';

// Pelanggan mengunggah foto referensi (contoh model buket dari galeri atau Google).
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'File gambar wajib dipilih.' }, { status: 400 });
    }

    const result = await saveImageUpload(file, 'references');
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ url: result.url }, { status: 201 });
  } catch (error) {
    console.error('Upload reference error:', error);
    return NextResponse.json({ error: 'Gagal mengunggah foto referensi.' }, { status: 500 });
  }
}
