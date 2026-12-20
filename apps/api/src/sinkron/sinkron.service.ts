import { Injectable, Logger } from '@nestjs/common';
import { WhatsappService } from '../whatsapp/whatsapp.service';

export interface Operasi { operationId: string; tipe: string;
  payload: Record<string, unknown>; dibuatPada: string; urutanPerangkat?: number }
function payloadSah(v: unknown, dalam = 0): boolean {
  if (dalam > 6) return false;
  if (v === null || ['string', 'number', 'boolean'].includes(typeof v))
    return typeof v !== 'string' || v.length <= 8000;
  if (Array.isArray(v)) return v.length <= 200 && v.every(x => payloadSah(x, dalam + 1));
  if (typeof v === 'object') {
    const entri = Object.entries(v as object);
    return entri.length <= 100 && entri.every(([k, x]) =>
      !['__proto__', 'constructor', 'prototype'].includes(k) && k.length <= 80
      && payloadSah(x, dalam + 1));
  }
  return false;
}
function operasiSah(op: Operasi): boolean {
  if (!op || typeof op !== 'object') return false;
  if (typeof op.operationId !== 'string' || !/^[A-Za-z0-9_-]{1,120}$/.test(op.operationId)) return false;
  if (!TIPE_SAH.has(op.tipe)) return false;
  if (!op.payload || typeof op.payload !== 'object' || Array.isArray(op.payload)) return false;
  if (JSON.stringify(op.payload).length > 32768 || !payloadSah(op.payload)) return false;
  const t = Date.parse(op.dibuatPada);
  if (!Number.isFinite(t) || t > Date.now() + 86400000 || t < Date.now() - 90 * 86400000) return false;
  if (op.urutanPerangkat !== undefined
    && (!Number.isInteger(op.urutanPerangkat) || op.urutanPerangkat < 0)) return false;
  return true;
}
const TIPE_SAH = new Set(['transaksi_baru', 'pembelian_baru', 'susut', 'harga_diterapkan',
  'pelanggan_baru', 'pelunasan_kasbon', 'rekap_wa_owner']);
// Tenant/kedai pilot (seed Meulaboh). Nanti dari JWT + keanggotaan.
const TENANT = '00000000-0000-4000-8000-000000000001';
const STORE = '00000000-0000-4000-8000-000000000002';

/** Penerima outbox offline: validasi, idempoten per operationId, simpan ke
 *  Supabase operasi_sinkron bila SUPABASE_SERVICE_KEY diatur (selain itu
 *  memori pengembangan, ditandai di status). Rekap WA diteruskan ke antrean. */
@Injectable()
export class SinkronService {
  private readonly log = new Logger(SinkronService.name);
  private terlihat = new Set<string>();
  constructor(private readonly wa: WhatsappService) {}

  status() {
    return { penyimpanan: process.env.SUPABASE_SERVICE_KEY
      ? 'supabase.operasi_sinkron' : 'memori (pengembangan)',
      operasiTerlihat: this.terlihat.size };
  }

  async terima(operasi: Operasi[]) {
    const diterima: string[] = [], duplikat: string[] = [];
    const ditolak: { operationId: string; alasan: string }[] = [];
    const urut = [...operasi].sort((a, b) =>
      (a.urutanPerangkat ?? 0) - (b.urutanPerangkat ?? 0));
    for (const op of urut) {
      if (!operasiSah(op)) {
        ditolak.push({ operationId: op?.operationId ?? '(tanpa id)',
          alasan: 'format operasi tidak sah' }); continue;
      }
      if (this.terlihat.has(op.operationId)) { duplikat.push(op.operationId); continue; }
      const ok = await this.simpan(op);
      if (!ok) { ditolak.push({ operationId: op.operationId,
        alasan: 'gagal simpan di server, coba lagi' }); continue; }
      this.terlihat.add(op.operationId);
      diterima.push(op.operationId);
      if (op.tipe === 'rekap_wa_owner') {
        const { shiftId, teks } = op.payload as { shiftId: string; teks: string };
        if (typeof shiftId === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(shiftId)
          && typeof teks === 'string' && teks.length <= 4000) await this.wa.antreRekap(shiftId, teks);
      }
    }
    return { diterima, duplikat, ditolak };
  }

  private async simpan(op: Operasi): Promise<boolean> {
    const kunci = process.env.SUPABASE_SERVICE_KEY, url = process.env.SUPABASE_URL;
    if (!kunci || !url) return true;
    const res = await fetch(`${url}/rest/v1/operasi_sinkron`, { signal: AbortSignal.timeout(8000),
      method: 'POST',
      headers: { apikey: kunci, Authorization: `Bearer ${kunci}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({ operation_id: op.operationId, tenant_id: TENANT,
        store_id: STORE, tipe: op.tipe, payload: op.payload,
        dibuat_pada: op.dibuatPada }),
    });
    if (!res.ok) this.log.error(`operasi_sinkron ${res.status}`);
    return res.ok;
  }
}
