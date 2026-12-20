import Dexie, { type Table } from 'dexie';

export interface BarisOutbox {
  operationId: string; tipe: string; payload: Record<string, unknown>;
  dibuatPada: string; urutanPerangkat: number;
}
export interface HargaDiterapkan {
  produkId: string; harga: number; diterapkanPada: string; dasar: string;
}
export interface AuditHarga {
  id: string; produkId: string; nama: string; lama: number; baru: number;
  dasar: string; pada: string;
}
export interface Batch {
  id: string; produkId: string; nama: string; satuan: string;
  qtyAwal: number; sisa: number; hargaBeli: number; supplier: string;
  caraBayar: 'tunai' | 'utang'; masukPada: string;
}
export interface Susut {
  id: string; produkId: string; nama: string; qty: number; satuan: string;
  alasan: string; nilaiModal: number; pada: string;
}
export interface Shift {
  id: string; kasir: string; modalAwal: number; dibukaPada: string;
  ditutupPada?: string; kasDihitung?: number; selisih?: number;
  rekapWa?: string; statusWa?: 'menunggu' | 'terkirim' | 'gagal';
}
export interface KasGerak {
  id: string; shiftId: string; arah: 'masuk' | 'keluar'; jumlah: number;
  keterangan: string; pada: string;
}
export interface Pelanggan { id: string; nama: string; telepon?: string; limit: number; dibuatPada: string }
export interface Pelunasan {
  id: string; pelangganId: string; nama: string; jumlah: number;
  shiftId?: string; pada: string;
}
export interface Pengguna {
  id: string; nama: string; peran: 'owner' | 'kasir';
  garam: string; hashPin: string; dibuatPada: string;
}
export interface Transaksi {
  id: string; dibuatPada: string; cara: 'tunai' | 'kasbon';
  pelanggan?: string; pelangganId?: string; total: number; shiftId?: string; dibayar?: number; kembalian?: number;
  item: { nama: string; qty: number; satuan: string; hargaSatuan: number; subtotal: number; modal?: number }[];
  modalTotal?: number;
}

class TampahDb extends Dexie {
  outbox!: Table<BarisOutbox, string>;
  transaksi!: Table<Transaksi, string>;
  harga!: Table<HargaDiterapkan, string>;
  auditHarga!: Table<AuditHarga, string>;
  batch!: Table<Batch, string>;
  susut!: Table<Susut, string>;
  shift!: Table<Shift, string>;
  kasGerak!: Table<KasGerak, string>;
  pelanggan!: Table<Pelanggan, string>;
  pelunasan!: Table<Pelunasan, string>;
  pengguna!: Table<Pengguna, string>;
  constructor() {
    super('tampah');
    this.version(1).stores({ outbox: 'operationId, urutanPerangkat' });
    this.version(2).stores({
      outbox: 'operationId, urutanPerangkat',
      transaksi: 'id, dibuatPada, cara',
    });
    this.version(7).stores({
      outbox: 'operationId, urutanPerangkat',
      transaksi: 'id, dibuatPada, cara, shiftId, pelangganId',
      harga: 'produkId', auditHarga: 'id, pada',
      batch: 'id, produkId, nama, masukPada', susut: 'id, pada',
      shift: 'id, dibukaPada', kasGerak: 'id, shiftId',
      pelanggan: 'id, nama', pelunasan: 'id, pelangganId, pada',
      pengguna: 'id, nama',
    });
    this.version(6).stores({
      outbox: 'operationId, urutanPerangkat',
      transaksi: 'id, dibuatPada, cara, shiftId, pelangganId',
      harga: 'produkId', auditHarga: 'id, pada',
      batch: 'id, produkId, nama, masukPada', susut: 'id, pada',
      shift: 'id, dibukaPada', kasGerak: 'id, shiftId',
      pelanggan: 'id, nama', pelunasan: 'id, pelangganId, pada',
    });
    this.version(5).stores({
      outbox: 'operationId, urutanPerangkat',
      transaksi: 'id, dibuatPada, cara, shiftId',
      harga: 'produkId', auditHarga: 'id, pada',
      batch: 'id, produkId, nama, masukPada', susut: 'id, pada',
      shift: 'id, dibukaPada', kasGerak: 'id, shiftId',
    });
    this.version(4).stores({
      outbox: 'operationId, urutanPerangkat',
      transaksi: 'id, dibuatPada, cara',
      harga: 'produkId',
      auditHarga: 'id, pada',
      batch: 'id, produkId, nama, masukPada',
      susut: 'id, pada',
    });
    this.version(3).stores({
      outbox: 'operationId, urutanPerangkat',
      transaksi: 'id, dibuatPada, cara',
      harga: 'produkId',
      auditHarga: 'id, pada',
    });
  }
}
export const db = new TampahDb();

let urutan = Date.now();
export async function shiftAktif(): Promise<Shift | undefined> {
  const semua = await db.shift.orderBy('dibukaPada').reverse().toArray();
  return semua.find((s) => !s.ditutupPada);
}
export async function simpanTransaksi(t: Transaksi) {
  const { konsumsiFifo } = await import('@tampah/shared');
  await db.transaction('rw', db.transaksi, db.outbox, db.batch, async () => {
    for (const item of t.item) {
      const batches = await db.batch.where('nama').equals(item.nama).toArray();
      const hasil = konsumsiFifo(batches, item.qty);
      item.modal = hasil.modal;
      for (const [id, sisa] of hasil.sisaBaru) await db.batch.update(id, { sisa });
    }
    t.modalTotal = t.item.reduce((a, i) => a + (i.modal ?? 0), 0);
    await db.transaksi.add(t);
    await db.outbox.add({
      operationId: t.id, tipe: 'transaksi_baru',
      payload: t as unknown as Record<string, unknown>,
      dibuatPada: t.dibuatPada, urutanPerangkat: ++urutan,
    });
  });
}

/** Piutang nyata per pelanggan: kasbon tercatat − pelunasan. */
export async function piutangPerPelanggan() {
  const [pelanggan, trx, lunas] = await Promise.all([
    db.pelanggan.toArray(), db.transaksi.where('cara').equals('kasbon').toArray(),
    db.pelunasan.toArray(),
  ]);
  return pelanggan.map((p) => {
    const kasbon = trx.filter((t) => t.pelangganId === p.id);
    const total = kasbon.reduce((a, t) => a + t.total, 0);
    const terbayar = lunas.filter((l) => l.pelangganId === p.id)
      .reduce((a, l) => a + l.jumlah, 0);
    const tertua = kasbon.sort((a, b) => a.dibuatPada.localeCompare(b.dibuatPada))[0];
    const umurHari = tertua && total > terbayar
      ? Math.floor((Date.now() - new Date(tertua.dibuatPada).getTime()) / 86400000) : 0;
    return { ...p, piutang: Math.max(0, total - terbayar), totalKasbon: total,
      terbayar, umurHari, lewat: umurHari > 7 && total > terbayar };
  }).sort((a, b) => b.piutang - a.piutang);
}
