import { db, piutangPerPelanggan, type Batch, type Pelunasan, type Shift, type Susut, type Transaksi } from './db';

export interface DataRekap {
  dari: string; sampai: string; // YYYY-MM-DD inklusif
  trx: Transaksi[]; batch: Batch[]; susut: Susut[]; shift: Shift[];
  pelunasan: Pelunasan[];
  piutang: Awaited<ReturnType<typeof piutangPerPelanggan>>;
  ringkasan: {
    omzet: number; transaksi: number; tunai: number; kasbonBaru: number;
    pelunasan: number; kasMasuk: number; pembelian: number; pembelianUtang: number;
    susut: number; modal: number; margin: number; marginPersen: number | null;
    piutangBerjalan: number; utangSupplier: number;
  };
  harian: { tanggal: string; omzet: number; transaksi: number; tunai: number;
    kasbonBaru: number; pelunasan: number; pembelian: number; susut: number; margin: number }[];
  komoditas: { nama: string; satuan: string; qty: number; omzet: number; modal: number; margin: number }[];
}

const kunciHari = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dalam = (iso: string, dari: string, sampai: string) => {
  const k = kunciHari(iso); return k >= dari && k <= sampai;
};

export async function muatRekap(dari: string, sampai: string): Promise<DataRekap> {
  const [semuaTrx, semuaBatch, semuaSusut, semuaShift, semuaLunas, piutang] = await Promise.all([
    db.transaksi.toArray(), db.batch.toArray(), db.susut.toArray(),
    db.shift.toArray(), db.pelunasan.toArray(), piutangPerPelanggan(),
  ]);
  const trx = semuaTrx.filter(t => dalam(t.dibuatPada, dari, sampai))
    .sort((a, b) => a.dibuatPada.localeCompare(b.dibuatPada));
  const batch = semuaBatch.filter(b => dalam(b.masukPada, dari, sampai))
    .sort((a, b) => a.masukPada.localeCompare(b.masukPada));
  const susut = semuaSusut.filter(s => dalam(s.pada, dari, sampai));
  const shift = semuaShift.filter(s => dalam(s.dibukaPada, dari, sampai))
    .sort((a, b) => a.dibukaPada.localeCompare(b.dibukaPada));
  const pelunasan = semuaLunas.filter(l => dalam(l.pada, dari, sampai));

  const omzet = trx.reduce((a, t) => a + t.total, 0);
  const tunai = trx.filter(t => t.cara === 'tunai').reduce((a, t) => a + t.total, 0);
  const kasbonBaru = omzet - tunai;
  const lunas = pelunasan.reduce((a, l) => a + l.jumlah, 0);
  const pembelian = batch.reduce((a, b) => a + b.qtyAwal * b.hargaBeli, 0);
  const modal = trx.reduce((a, t) => a + (t.modalTotal ?? 0), 0);

  const perHari = new Map<string, DataRekap['harian'][number]>();
  const hari = (iso: string) => {
    const k = kunciHari(iso);
    if (!perHari.has(k)) perHari.set(k, { tanggal: k, omzet: 0, transaksi: 0, tunai: 0,
      kasbonBaru: 0, pelunasan: 0, pembelian: 0, susut: 0, margin: 0 });
    return perHari.get(k)!;
  };
  for (const t of trx) {
    const h = hari(t.dibuatPada);
    h.omzet += t.total; h.transaksi++;
    if (t.cara === 'tunai') h.tunai += t.total; else h.kasbonBaru += t.total;
    h.margin += t.total - (t.modalTotal ?? 0);
  }
  for (const l of pelunasan) hari(l.pada).pelunasan += l.jumlah;
  for (const b of batch) hari(b.masukPada).pembelian += b.qtyAwal * b.hargaBeli;
  for (const s of susut) hari(s.pada).susut += s.nilaiModal;

  const perKom = new Map<string, DataRekap['komoditas'][number]>();
  for (const t of trx) for (const i of t.item) {
    const k = perKom.get(i.nama) ?? { nama: i.nama, satuan: i.satuan, qty: 0, omzet: 0, modal: 0, margin: 0 };
    k.qty += i.qty; k.omzet += i.subtotal; k.modal += i.modal ?? 0;
    k.margin = k.omzet - k.modal;
    perKom.set(i.nama, k);
  }

  return {
    dari, sampai, trx, batch, susut, shift, pelunasan, piutang,
    ringkasan: {
      omzet, transaksi: trx.length, tunai, kasbonBaru, pelunasan: lunas,
      kasMasuk: tunai + lunas, pembelian,
      pembelianUtang: batch.filter(b => b.caraBayar === 'utang')
        .reduce((a, b) => a + b.qtyAwal * b.hargaBeli, 0),
      susut: susut.reduce((a, s) => a + s.nilaiModal, 0),
      modal, margin: omzet - modal,
      marginPersen: omzet > 0 && modal > 0 ? ((omzet - modal) / omzet) * 100 : null,
      piutangBerjalan: piutang.reduce((a, p) => a + p.piutang, 0),
      utangSupplier: semuaBatch.filter(b => b.caraBayar === 'utang')
        .reduce((a, b) => a + b.qtyAwal * b.hargaBeli, 0),
    },
    harian: [...perHari.values()].sort((a, b) => a.tanggal.localeCompare(b.tanggal)),
    komoditas: [...perKom.values()].sort((a, b) => b.omzet - a.omzet),
  };
}

const RP = '"Rp"#,##0';
const TGL = 'dd/mm/yyyy';
const TGL_JAM = 'dd/mm/yyyy hh:mm';
type Sel = string | number | Date | { value: string | number | Date; format?: string; fontWeight?: 'bold' } | null;
const kepala = (judul: string[]): Sel[] => judul.map(j => ({ value: j, fontWeight: 'bold' as const }));
const rpSel = (n: number): Sel => ({ value: Math.round(n), format: RP });
const tglSel = (iso: string): Sel => ({ value: new Date(iso), format: TGL_JAM });
const hariSel = (k: string): Sel => ({ value: new Date(k + 'T00:00:00'), format: TGL });
const lebar = (...w: number[]) => w.map(width => ({ width }));

/** Unduh .xlsx sungguhan, digenerate di perangkat (offline). Library dimuat dinamis. */
export async function eksporExcel(d: DataRekap, namaKedai = 'Kedai Sayur Meulaboh') {
  const { default: tulisXlsx } = await import('write-excel-file/browser');
  const r = d.ringkasan;
  const periode = `${d.dari} s.d. ${d.sampai}`;
  const lembar = [
    { sheet: 'Ringkasan', columns: lebar(34, 22), data: [
      [{ value: `Rekap Tampah — ${namaKedai}`, fontWeight: 'bold' as const }],
      ['Periode', periode],
      ['Diekspor', tglSel(new Date().toISOString())],
      [],
      kepala(['Ukuran', 'Nilai']),
      ['Omzet', rpSel(r.omzet)],
      ['Jumlah transaksi', r.transaksi],
      ['Tunai masuk', rpSel(r.tunai)],
      ['Kasbon baru', rpSel(r.kasbonBaru)],
      ['Pelunasan kasbon', rpSel(r.pelunasan)],
      ['Kas masuk (tunai + pelunasan)', rpSel(r.kasMasuk)],
      ['Pembelian (modal masuk)', rpSel(r.pembelian)],
      ['  di antaranya utang supplier', rpSel(r.pembelianUtang)],
      ['Susut / rusak (nilai modal)', rpSel(r.susut)],
      ['Modal terjual (FIFO)', rpSel(r.modal)],
      ['Margin kotor', rpSel(r.margin)],
      ['Margin kotor (%)', r.marginPersen === null ? '—'
        : { value: r.marginPersen / 100, format: '0.0%' }],
      ['Piutang berjalan (semua waktu)', rpSel(r.piutangBerjalan)],
      ['Utang supplier tercatat (semua waktu)', rpSel(r.utangSupplier)],
    ] },
    { sheet: 'Harian', columns: lebar(14, 16, 12, 16, 16, 16, 16, 14, 16), data: [
      kepala(['Tanggal', 'Omzet', 'Transaksi', 'Tunai', 'Kasbon baru', 'Pelunasan', 'Pembelian', 'Susut', 'Margin kotor']),
      ...d.harian.map(h => [hariSel(h.tanggal), rpSel(h.omzet), h.transaksi, rpSel(h.tunai),
        rpSel(h.kasbonBaru), rpSel(h.pelunasan), rpSel(h.pembelian), rpSel(h.susut), rpSel(h.margin)]),
    ] },
    { sheet: 'Per Komoditas', columns: lebar(24, 10, 12, 16, 16, 16), data: [
      kepala(['Komoditas', 'Satuan', 'Qty terjual', 'Omzet', 'Modal FIFO', 'Margin kotor']),
      ...d.komoditas.map(k => [k.nama, k.satuan, { value: k.qty, format: '#,##0.##' },
        rpSel(k.omzet), rpSel(k.modal), rpSel(k.margin)]),
    ] },
    { sheet: 'Transaksi', columns: lebar(18, 12, 22, 44, 16, 16, 14), data: [
      kepala(['Waktu', 'Cara', 'Pelanggan', 'Item', 'Total', 'Modal FIFO', 'Dibayar']),
      ...d.trx.map(t => [tglSel(t.dibuatPada), t.cara, t.pelanggan ?? '',
        t.item.map(i => `${i.nama} ${i.qty} ${i.satuan}`).join('; '),
        rpSel(t.total), rpSel(t.modalTotal ?? 0),
        t.dibayar === undefined ? null : rpSel(t.dibayar)]),
    ] },
    { sheet: 'Kasbon', columns: lebar(24, 16, 16, 16, 16, 16, 14), data: [
      kepala(['Pelanggan', 'Telepon', 'Limit', 'Total kasbon', 'Terbayar', 'Piutang', 'Umur tertua (hari)']),
      ...d.piutang.map(p => [p.nama, p.telepon ?? '', rpSel(p.limit), rpSel(p.totalKasbon),
        rpSel(p.terbayar), rpSel(p.piutang), p.umurHari]),
      [],
      kepala(['Pelunasan dalam periode', '', '', '', '', '', '']),
      kepala(['Waktu', 'Pelanggan', 'Jumlah', '', '', '', '']),
      ...d.pelunasan.map(l => [tglSel(l.pada), l.nama, rpSel(l.jumlah)]),
    ] },
    { sheet: 'Pembelian', columns: lebar(18, 24, 12, 10, 16, 16, 26, 12, 12), data: [
      kepala(['Masuk', 'Komoditas', 'Qty awal', 'Satuan', 'Harga beli', 'Total', 'Supplier', 'Cara bayar', 'Sisa']),
      ...d.batch.map(b => [tglSel(b.masukPada), b.nama, { value: b.qtyAwal, format: '#,##0.##' },
        b.satuan, rpSel(b.hargaBeli), rpSel(b.qtyAwal * b.hargaBeli), b.supplier, b.caraBayar,
        { value: b.sisa, format: '#,##0.##' }]),
      [],
      kepala(['Susut dalam periode', '', '', '', '', '', '', '', '']),
      kepala(['Waktu', 'Komoditas', 'Qty', 'Satuan', 'Alasan', 'Nilai modal', '', '', '']),
      ...d.susut.map(s => [tglSel(s.pada), s.nama, { value: s.qty, format: '#,##0.##' },
        s.satuan, s.alasan, rpSel(s.nilaiModal)]),
    ] },
    { sheet: 'Shift', columns: lebar(22, 18, 18, 16, 16, 16, 14), data: [
      kepala(['Kasir', 'Dibuka', 'Ditutup', 'Modal awal', 'Kas dihitung', 'Selisih', 'Status WA']),
      ...d.shift.map(s => [s.kasir, tglSel(s.dibukaPada),
        s.ditutupPada ? tglSel(s.ditutupPada) : 'masih berjalan',
        rpSel(s.modalAwal),
        s.kasDihitung === undefined ? null : rpSel(s.kasDihitung),
        s.selisih === undefined ? null : rpSel(s.selisih),
        s.statusWa ?? '']),
    ] },
  ];
  const berkas = `tampah-rekap-${d.dari.replaceAll('-', '')}-${d.sampai.replaceAll('-', '')}.xlsx`;
  await tulisXlsx(lembar as never).toFile(berkas);
  return berkas;
}
