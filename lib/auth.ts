import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret && process.env.NODE_ENV === 'production') {
  throw new Error('JWT_SECRET wajib diisi di environment production.');
}

// Fallback hanya untuk development lokal.
const secretKey = new TextEncoder().encode(jwtSecret || 'dev-only-secret-ganti-di-env');

export interface UserSession {
  user_id: number;
  name: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN' | 'OWNER';
}

export async function signToken(payload: UserSession): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secretKey);
}

export async function verifyToken(token: string): Promise<UserSession | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey);
    return payload as unknown as UserSession;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<UserSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('shofie_token')?.value;
  if (!token) return null;
  return await verifyToken(token);
}