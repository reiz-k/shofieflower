import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { saveImageUpload } from '@/lib/uploads';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'File gambar wajib dipilih.' }, { status: 400 });
    }

    const result = await saveImageUpload(file, 'products');
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ url: result.url });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Gagal mengunggah gambar produk.' }, { status: 500 });
  }
}
