import { db } from './db';

const API = import.meta.env.VITE_API_URL ?? 'https://tampah-api.vercel.app';
let berjalan = false;

/** Dorong outbox ke NestJS. Hanya operasi yang diakui server (diterima atau
 *  duplikat) yang dihapus lokal; sisanya tetap antre untuk dicoba lagi. */
export async function sinkronkan(): Promise<{ terkirim: number; sisa: number }> {
  if (berjalan || !navigator.onLine) return { terkirim: 0, sisa: await db.outbox.count() };
  berjalan = true;
  try {
    const operasi = await db.outbox.orderBy('urutanPerangkat').limit(100).toArray();
    if (!operasi.length) return { terkirim: 0, sisa: 0 };
    const token = localStorage.getItem('tampah-token-perangkat');
    const res = await fetch(`${API}/sinkron/operasi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json',
        ...(token ? { 'X-Tampah-Token': token } : {}) },
      body: JSON.stringify({ operasi }),
    });
    if (!res.ok) throw new Error(`API ${res.status}`);
    const hasil = await res.json() as { diterima: string[]; duplikat: string[] };
    const diakui = [...hasil.diterima, ...hasil.duplikat];
    await db.outbox.bulkDelete(diakui);
    if (diakui.length) localStorage.setItem('tampah-sinkron-terakhir', new Date().toISOString());
    return { terkirim: diakui.length, sisa: await db.outbox.count() };
  } catch {
    return { terkirim: 0, sisa: await db.outbox.count() };
  } finally { berjalan = false; }
}

export function mulaiSinkronOtomatis(saatBerubah: (sisa: number) => void) {
  const jalan = () => sinkronkan().then(h => saatBerubah(h.sisa));
  jalan();
  const id = setInterval(jalan, 30000);
  window.addEventListener('online', jalan);
  return () => { clearInterval(id); window.removeEventListener('online', jalan); };
}
