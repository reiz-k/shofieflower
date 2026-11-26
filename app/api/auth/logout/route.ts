import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ message: 'Berhasil keluar' });
  response.cookies.set('shofie_token', '', {
    httpOnly: true,
    expires: new Date(0),
    path: '/',
  });
  return response;
}