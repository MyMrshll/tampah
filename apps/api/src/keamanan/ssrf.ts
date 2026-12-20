import { lookup } from 'dns/promises';
import { isIP } from 'net';

/** Penjaga SSRF untuk fetch berita: hanya https, host allowlist sumber lokal
 *  dikenal, blokir alamat privat/reserved/metadata, redirect divalidasi ulang,
 *  timeout + batas ukuran respons. */
export const HOST_BERITA = (process.env.AI_PASAR_HOST_DIIZINKAN ?? 'kupasan.com')
  .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
function ipPrivat(ip: string): boolean {
  if (ip.includes(':')) {
    const x = ip.toLowerCase();
    return x === '::1' || x.startsWith('fe80') || x.startsWith('fc') || x.startsWith('fd')
      || x.startsWith('::ffff:127.') || x.startsWith('::ffff:10.') || x.startsWith('::ffff:192.168.');
  }
  const [a, b] = ip.split('.').map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254)
    || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
    || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}
export async function urlBeritaSah(mentah: string): Promise<URL> {
  let u: URL;
  try { u = new URL(mentah); } catch { throw new Error('URL tidak sah'); }
  if (u.protocol !== 'https:') throw new Error('Hanya URL https yang diizinkan');
  if (u.username || u.password) throw new Error('URL ber-kredensial ditolak');
  if (u.port && u.port !== '443') throw new Error('Port non-standar ditolak');
  const host = u.hostname.toLowerCase();
  if (!HOST_BERITA.some(h => host === h || host.endsWith('.' + h)))
    throw new Error('Host sumber tidak ada di allowlist');
  if (isIP(host)) throw new Error('URL alamat IP ditolak');
  const alamat = await lookup(host, { all: true });
  if (!alamat.length || alamat.some(a => ipPrivat(a.address)))
    throw new Error('Host mengarah ke alamat non-publik');
  return u;
}
export async function fetchBeritaAman(mentah: string): Promise<string> {
  let url = await urlBeritaSah(mentah);
  for (let lompat = 0; lompat <= 3; lompat++) {
    const res = await fetch(url, { redirect: 'manual',
      signal: AbortSignal.timeout(8000),
      headers: { 'User-Agent': 'Tampah-AI-Pasar/0.1' } });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const tujuan = res.headers.get('location');
      if (!tujuan) throw new Error('Redirect tanpa tujuan');
      url = await urlBeritaSah(new URL(tujuan, url).toString());
      continue;
    }
    if (!res.ok) throw new Error(`Fetch ${res.status} dari sumber berita`);
    const tipe = res.headers.get('content-type') ?? '';
    if (!/text\/html|text\/plain|application\/xhtml/.test(tipe))
      throw new Error('Tipe konten sumber tidak didukung');
    const pembaca = res.body?.getReader();
    if (!pembaca) return (await res.text()).slice(0, 1_000_000);
    const potongan: Uint8Array[] = []; let total = 0;
    for (;;) {
      const { done, value } = await pembaca.read();
      if (done) break;
      total += value.length;
      if (total > 1_000_000) { await pembaca.cancel(); throw new Error('Respons sumber terlalu besar'); }
      potongan.push(value);
    }
    return Buffer.concat(potongan).toString('utf8');
  }
  throw new Error('Terlalu banyak redirect');
}
