import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('shofie_token')?.value;
  const session = token ? await verifyToken(token) : null;

  // 1. Proteksi Rute Admin
  if (pathname.startsWith('/admin')) {
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.redirect(new URL(`/login?redirect=${encodeURIComponent(pathname)}`, request.url));
    }
  }

  // 2. Proteksi Rute Owner
  if (pathname.startsWith('/owner')) {
    if (!session || session.role !== 'OWNER') {
      return NextResponse.redirect(new URL(`/login?redirect=${encodeURIComponent(pathname)}`, request.url));
    }
  }

  // 3. Proteksi Rute Checkout, Keranjang, dan Riwayat Pesanan
  if (
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/cart') ||
    pathname.startsWith('/orders') ||
    pathname.startsWith('/profile')
  ) {
    if (!session) {
      return NextResponse.redirect(new URL(`/login?redirect=${encodeURIComponent(pathname)}`, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/owner/:path*', '/checkout/:path*', '/cart/:path*', '/orders/:path*', '/profile/:path*'],
};