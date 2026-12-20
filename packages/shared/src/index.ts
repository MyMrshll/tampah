export const SATUAN = ['kg', 'ons', 'gram', 'ikat', 'butir', 'pcs', 'papan', 'liter'] as const;
export type Satuan = (typeof SATUAN)[number];

export type Peran = 'owner' | 'kasir';

export interface OperasiSinkron {
  operationId: string;
  tenantId: string;
  storeId: string;
  tipe: string;
  payload: Record<string, unknown>;
  dibuatPada: string; // ISO, waktu perangkat
  urutanPerangkat: number;
}

export function formatRupiah(n: number): string {
  return 'Rp' + Math.round(n).toLocaleString('id-ID');
}

export function bulatkanKe100(n: number): number {
  return Math.round(n / 100) * 100;
}

export interface BatchStok { id: string; sisa: number; hargaBeli: number; masukPada: string }
/** Konsumsi FIFO: ambil dari batch tertua dulu. Mengembalikan rincian ambilan,
 *  sisa batch setelahnya, total modal, dan kekurangan bila stok tidak cukup. */
export function konsumsiFifo(batch: BatchStok[], qty: number) {
  const urut = [...batch].filter(b => b.sisa > 0)
    .sort((a, b) => a.masukPada.localeCompare(b.masukPada));
  let perlu = qty, modal = 0;
  const ambilan: { batchId: string; qty: number; hargaBeli: number }[] = [];
  const sisaBaru = new Map<string, number>();
  for (const b of urut) {
    if (perlu <= 0) break;
    const ambil = Math.min(b.sisa, perlu);
    ambilan.push({ batchId: b.id, qty: ambil, hargaBeli: b.hargaBeli });
    sisaBaru.set(b.id, +(b.sisa - ambil).toFixed(4));
    modal += ambil * b.hargaBeli; perlu = +(perlu - ambil).toFixed(4);
  }
  return { ambilan, sisaBaru, modal: Math.round(modal), kurang: Math.max(0, perlu) };
}
