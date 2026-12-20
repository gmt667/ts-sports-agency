import { SignJWT, jwtVerify } from 'jose';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHash } from 'crypto';
import { one } from './db';

const COOKIE = 'ts_admin';
const MAX_AGE = 60 * 60 * 2; // admin is signed out after 2 hours

function secret() {
  const s = process.env.AUTH_SECRET || createHash('sha256').update('ts-agency|' + (process.env.DATABASE_URL || process.env.POSTGRES_URL || 'dev')).digest('hex');
  return new TextEncoder().encode(s);
}

/** Part of the session, so changing a password signs out every other device. */
const stamp = (hash) => createHash('sha256').update(hash).digest('hex').slice(0, 16);

export async function startSession(userId, passwordHash) {
  const token = await new SignJWT({ uid: userId, pw: stamp(passwordHash) }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(MAX_AGE + 's').sign(secret());
  cookies().set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: MAX_AGE });
}
export function endSession() { cookies().set(COOKIE, '', { path: '/', maxAge: 0 }); }

export async function getUser() {
  const t = cookies().get(COOKIE)?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, secret());
    const row = await one('SELECT id, username, name, password_hash FROM users WHERE id=$1', [payload.uid]);
    if (!row || payload.pw !== stamp(row.password_hash)) return null;
    const { password_hash, ...user } = row;
    return user;
  } catch { return null; }
}
/** Every admin page and every admin action calls this first. */
export async function requireUser() {
  const u = await getUser();
  if (!u) redirect('/admin/login');
  return u;
}
export function clientIp() {
  const h = headers();
  return (h.get('x-forwarded-for') || h.get('x-real-ip') || '0.0.0.0').split(',')[0].trim();
}
