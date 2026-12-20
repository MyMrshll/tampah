import { createHash, timingSafeEqual } from 'crypto';
import type { NextFunction, Request, Response } from 'express';

/** Kontrol keamanan lintas endpoint: header, CORS allowlist, rate limit,
 *  token API. Rate limit in-memory per instance (serverless: bukan global). */
const ASAL_BAWAAN = ['https://tampah.vercel.app', 'http://localhost:5173',
  'http://127.0.0.1:5173', 'http://localhost:3000'];
export function asalDiizinkan(): string[] {
  const dariEnv = (process.env.CORS_ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean);
  return dariEnv.length ? dariEnv : ASAL_BAWAAN;
}
const ember = new Map<string, { n: number; reset: number }>();
function batas(req: Request): { maks: number; kunci: string } {
  const p = req.path;
  if (p.startsWith('/ai-pasar/ekstrak') || p.startsWith('/ai-pasar/fetch'))
    return { maks: 10, kunci: 'ai' };
  if (req.method === 'POST') return { maks: 60, kunci: 'post' };
  return { maks: 240, kunci: 'get' };
}
export function middlewareKeamanan(req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store');
  if (req.secure || req.headers['x-forwarded-proto'] === 'https')
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  const asal = req.headers.origin;
  if (asal && asalDiizinkan().includes(asal)) {
    res.setHeader('Access-Control-Allow-Origin', asal);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tampah-Token');
    res.setHeader('Access-Control-Max-Age', '600');
  }
  if (req.method === 'OPTIONS') { res.status(asal && asalDiizinkan().includes(asal) ? 204 : 403).end(); return; }
  const ip = String(req.headers['x-forwarded-for'] ?? req.ip ?? 'tak-dikenal').split(',')[0].trim();
  const { maks, kunci } = batas(req);
  const k = `${ip}|${kunci}`, kini = Date.now();
  let e = ember.get(k);
  if (!e || e.reset <= kini) { e = { n: 0, reset: kini + 60000 }; ember.set(k, e); }
  e.n++;
  res.setHeader('X-RateLimit-Limit', String(maks));
  res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maks - e.n)));
  if (e.n > maks) { res.status(429).json({ pesan: 'Terlalu banyak permintaan, coba lagi sebentar.' }); return; }
  if (ember.size > 10000) for (const [kk, vv] of ember) if (vv.reset <= kini) ember.delete(kk);
  next();
}
function samaAman(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}
/** Token admin/server (TAMPAH_API_TOKEN) untuk endpoint sensitif.
 *  Fail closed: tanpa token terkonfigurasi, endpoint admin ditolak di produksi. */
export function tokenAdminSah(req: Request): boolean {
  const token = process.env.TAMPAH_API_TOKEN;
  if (!token) return process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1';
  const dariHeader = String(req.headers['x-tampah-token'] ?? '');
  const bearer = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
  return samaAman(dariHeader || bearer, token);
}
/** Token perangkat untuk sinkronisasi (TAMPAH_SINKRON_TOKEN).
 *  Bila belum diatur: mode pilot terbuka (risiko terdokumentasi), agar
 *  perangkat pilot tidak terkunci sebelum provisioning token dilakukan. */
export function tokenSinkronSah(req: Request): boolean {
  const token = process.env.TAMPAH_SINKRON_TOKEN;
  if (!token) return true;
  const dariHeader = String(req.headers['x-tampah-token'] ?? '');
  const bearer = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
  return samaAman(dariHeader || bearer, token);
}
export function modeAuth() {
  return { tokenAdminTerkonfigurasi: Boolean(process.env.TAMPAH_API_TOKEN),
    tokenSinkronTerkonfigurasi: Boolean(process.env.TAMPAH_SINKRON_TOKEN) };
}
