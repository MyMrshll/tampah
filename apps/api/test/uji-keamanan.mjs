// Uji regresi keamanan lokal (data uji, bukan produksi).
process.env.VERCEL = '1'; process.env.NODE_ENV = 'production';
process.env.TAMPAH_API_TOKEN = 'token-admin-uji';
process.env.TAMPAH_SINKRON_TOKEN = 'token-perangkat-uji';
import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const handler = require('../api/index.js');
const server = http.createServer(handler);
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}`;
let lulus = 0, gagal = 0;
const cek = (nama, kondisi) => { kondisi ? lulus++ : gagal++;
  console.log(`${kondisi ? 'LULUS' : 'GAGAL'} ${nama}`); };
const H = { 'Content-Type': 'application/json' };
let r = await fetch(`${base}/health`);
cek('health publik 200 + header nosniff', r.status === 200 && r.headers.get('x-content-type-options') === 'nosniff');
r = await fetch(`${base}/ai-pasar/status`);
cek('status admin tanpa token 401', r.status === 401);
r = await fetch(`${base}/ai-pasar/status`, { headers: { 'X-Tampah-Token': 'token-admin-uji' } });
cek('status admin dengan token 200', r.status === 200);
r = await fetch(`${base}/ai-pasar/ekstrak`, { method: 'POST', headers: H,
  body: JSON.stringify({ url: 'http://169.254.169.254/latest/meta-data/' }) });
cek('ekstrak tanpa token ditolak sebelum SSRF', r.status === 401);
for (const url of ['https://169.254.169.254/', 'https://localhost/admin',
  'http://kupasan.com/x', 'https://evil.example.com/x', 'https://kupasan.com@evil.example.com/']) {
  r = await fetch(`${base}/ai-pasar/ekstrak`, { method: 'POST',
    headers: { ...H, 'X-Tampah-Token': 'token-admin-uji' }, body: JSON.stringify({ url }) });
  const t = await r.text();
  cek(`SSRF ditolak: ${url}`, r.status >= 400 && !t.includes('meta-data'));
}
r = await fetch(`${base}/sinkron/operasi`, { method: 'POST', headers: H,
  body: JSON.stringify({ operasi: [] }) });
cek('sinkron tanpa token perangkat 401', r.status === 401);
const op = { operationId: 'uji-1', tipe: 'transaksi_baru', payload: { total: 1000 },
  dibuatPada: new Date().toISOString(), urutanPerangkat: 1 };
r = await fetch(`${base}/sinkron/operasi`, { method: 'POST',
  headers: { ...H, 'X-Tampah-Token': 'token-perangkat-uji' },
  body: JSON.stringify({ operasi: [op, { ...op, operationId: 'uji-2', tipe: 'jahat' },
    { ...op, operationId: 'uji-3', payload: { x: 'a'.repeat(40000) } }] }) });
const hasil = await r.json();
cek('operasi sah diterima, tipe jahat & payload raksasa ditolak',
  hasil.diterima?.includes('uji-1') && hasil.ditolak?.length === 2);
r = await fetch(`${base}/sinkron/operasi`, { method: 'POST',
  headers: { ...H, 'X-Tampah-Token': 'token-perangkat-uji' },
  body: JSON.stringify({ operasi: [], ekstra: 1 }) });
cek('field tak dikenal 400', r.status === 400);
r = await fetch(`${base}/sinkron/operasi`, { method: 'POST',
  headers: { ...H, 'X-Tampah-Token': 'token-perangkat-uji' },
  body: JSON.stringify({ operasi: [{ ...op, payload: { isi: 'a'.repeat(300000) } }] }) });
cek('body >256kb ditolak', r.status === 413 || r.status === 400);
r = await fetch(`${base}/health`, { headers: { Origin: 'https://jahat.example.com' } });
cek('CORS origin asing tidak diberi ACAO', !r.headers.get('access-control-allow-origin'));
r = await fetch(`${base}/health`, { headers: { Origin: 'https://tampah.vercel.app' } });
cek('CORS origin sah diberi ACAO', r.headers.get('access-control-allow-origin') === 'https://tampah.vercel.app');
r = await fetch(`${base}/whatsapp/rekap`, { method: 'POST', headers: H,
  body: JSON.stringify({ shiftId: 's1', teks: 'halo' }) });
cek('whatsapp rekap tanpa token 401', r.status === 401);
r = await fetch(`${base}/tidak-ada`);
const teks404 = await r.text();
cek('404 tanpa stack trace', r.status === 404 && !/at\s+\w+\s+\(/.test(teks404));
let kena429 = false;
for (let i = 0; i < 15; i++) {
  r = await fetch(`${base}/ai-pasar/fetch`, { method: 'POST',
    headers: { ...H, 'X-Tampah-Token': 'salah' }, body: '{}' });
  if (r.status === 429) { kena429 = true; break; }
}
cek('rate limit endpoint AI 429', kena429);
console.log(`\n${lulus} lulus, ${gagal} gagal`);
server.close();
process.exit(gagal ? 1 : 0);
