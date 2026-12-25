import { deleteCookie, getCookie, setCookie } from '@tanstack/react-start/server';

const COOKIE = 'agro_session';
const SESSION_DAYS = 7;
const ITERATIONS = 100_000;
const enc = new TextEncoder();

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

function sessionSecret() {
  const secret = process.env.ZITE_SESSION_SECRET;
  if (!secret) throw new Error('ZITE_SESSION_SECRET is not set');
  return secret;
}

async function hmac(data: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(sessionSecret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data))));
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Stored as `pbkdf2$<iterations>$<salt>$<hash>`. */
export async function hashPassword(password: string, saltB64?: string, iterations = ITERATIONS) {
  const salt = saltB64 ? fromB64url(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return `pbkdf2$${iterations}$${b64url(salt)}$${b64url(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, stored: unknown) {
  const parts = String(stored ?? '').split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const again = await hashPassword(password, parts[2], Number(parts[1]));
  return safeEqual(again, String(stored));
}

export function verifySuperAdminPassword(password: string) {
  const expected = process.env.ZITE_SUPERADMIN_PASSWORD;
  if (!expected) throw new Error('ZITE_SUPERADMIN_PASSWORD is not set');
  return safeEqual(password, expected);
}

export interface SessionCookie {
  email: string;
  mode: 'admin' | 'client';
  exp: number;
}

export async function startSession(email: string, mode: 'admin' | 'client') {
  const payload = b64url(enc.encode(JSON.stringify({ email, mode, exp: Date.now() + SESSION_DAYS * 864e5 })));
  setCookie(COOKIE, `${payload}.${await hmac(payload)}`, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function readSession(): Promise<SessionCookie | null> {
  const raw = getCookie(COOKIE);
  if (!raw) return null;
  const [payload, sig] = raw.split('.');
  if (!payload || !sig || !safeEqual(sig, await hmac(payload))) return null;
  try {
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as SessionCookie;
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

export function endSession() {
  deleteCookie(COOKIE, { path: '/' });
}
