import { useEffect, useState } from 'react';
import { db, piutangPerPelanggan, shiftAktif, type Batch, type Shift, type Susut, type Transaksi } from './db';
import { KATALOG } from './katalog';

const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const hariIni = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

export default function Beranda() {
  const [trx, setTrx] = useState<Transaksi[]>([]);
  const [batch, setBatch] = useState<Batch[]>([]);
  const [susut, setSusut] = useState<Susut[]>([]);
  const [shift, setShift] = useState<Shift | undefined>();
  const [antrean, setAntrean] = useState(0);
  const [piutangNyata, setPiutangNyata] = useState(0);

  useEffect(() => {
    db.transaksi.toArray().then(setTrx);
    db.batch.toArray().then(setBatch);
    db.susut.toArray().then(setSusut);
    shiftAktif().then(setShift);
    db.outbox.count().then(setAntrean);
    piutangPerPelanggan().then(r => setPiutangNyata(r.reduce((a, x) => a + x.piutang, 0)));
  }, []);

  const hari = trx.filter(t => hariIni(t.dibuatPada));
  const omzet = hari.reduce((a, t) => a + t.total, 0);
  const tunai = hari.filter(t => t.cara === 'tunai').reduce((a, t) => a + t.total, 0);
  const kasbonBaru = hari.filter(t => t.cara === 'kasbon').reduce((a, t) => a + t.total, 0);
  const modal = hari.reduce((a, t) => a + (t.modalTotal ?? 0), 0);
  const margin = omzet > 0 && modal > 0 ? ((omzet - modal) / omzet) * 100 : null;
  const susutHari = susut.filter(s => hariIni(s.pada));
  const nilaiSusut = susutHari.reduce((a, s) => a + s.nilaiModal, 0);
  const beliHari = batch.filter(b => hariIni(b.masukPada));
  const belanja = beliHari.reduce((a, b) => a + b.qtyAwal * b.hargaBeli, 0);
  const utangSupplier = batch.filter(b => b.caraBayar === 'utang')
    .reduce((a, b) => a + b.qtyAwal * b.hargaBeli, 0);
  const piutang = piutangNyata;

  const perKomoditas = new Map<string, { qty: number; satuan: string; omzet: number; modal: number }>();
  for (const t of hari) for (const i of t.item) {
    const k = perKomoditas.get(i.nama) ?? { qty: 0, satuan: i.satuan, omzet: 0, modal: 0 };
    k.qty += i.qty; k.omzet += i.subtotal; k.modal += i.modal ?? 0;
    perKomoditas.set(i.nama, k);
  }
  const terlaris = [...perKomoditas.entries()].sort((a, b) => b[1].omzet - a[1].omzet);
  const stokTipis = KATALOG.map(p => ({
    p, sisa: batch.filter(b => b.produkId === p.id).reduce((a, b) => a + b.sisa, 0),
  })).filter(x => x.sisa > 0 && x.sisa <= (x.p.satuan === 'kg' ? 2 : 10));
  const kosong = hari.length === 0 && batch.length === 0;

  return (
    <section className="harga">
      <div className="bento">
        <article className="tile hero">
          <span className="label terang">Omzet hari ini</span>
          <strong className="angka" style={{ fontSize: 34 }}>{rp(omzet)}</strong>
          <span>{hari.length} transaksi{margin !== null
            ? ` · margin kotor ${margin.toFixed(1).replace('.', ',')}%` : ' · margin muncul setelah stok batch tercatat'}</span>
          <small>{shift ? `Shift ${shift.kasir} berjalan` : 'Shift belum dibuka'} · antrean sinkron {antrean}</small>
        </article>
        <article className="tile"><span className="label">Tunai masuk</span>
          <strong className="angka" style={{ fontSize: 22 }}>{rp(tunai)}</strong>
          <small>{hari.filter(t => t.cara === 'tunai').length} transaksi tunai</small></article>
        <article className="tile"><span className="label">Kasbon</span>
          <strong className="angka" style={{ fontSize: 22 }}>{rp(piutang)}</strong>
          <small>baru hari ini {rp(kasbonBaru)} · sudah dikurangi pelunasan</small></article>
        <article className="tile"><span className="label">Susut hari ini</span>
          <strong className="angka" style={{ fontSize: 22 }}>{rp(nilaiSusut)}</strong>
          <small>{susutHari.length} catatan{omzet > 0 ? ` · ${((nilaiSusut / omzet) * 100).toFixed(1).replace('.', ',')}% omzet` : ''}</small></article>
        <article className="tile"><span className="label">Belanja hari ini</span>
          <strong className="angka" style={{ fontSize: 22 }}>{rp(belanja)}</strong>
          <small>{beliHari.length} batch masuk</small></article>
        <article className="tile tile-lebar"><span className="label">Terlaris hari ini</span>
          {terlaris.length === 0 ? <small>Belum ada penjualan tercatat hari ini.</small>
            : terlaris.slice(0, 3).map(([nama, k]) => (
              <p key={nama} className="angka" style={{ margin: '3px 0' }}>
                {nama} · {+k.qty.toFixed(2)} {k.satuan} · {rp(k.omzet)}</p>))}
        </article>
        <article className="tile"><span className="label">Stok menipis</span>
          <strong style={{ fontSize: 22 }}>{stokTipis.length} item</strong>
          <small>{stokTipis.map(x => x.p.nama).join(', ') || 'aman'}</small></article>
        <article className="tile"><span className="label">Utang supplier</span>
          <strong className="angka" style={{ fontSize: 22 }}>{rp(utangSupplier)}</strong>
          <small>dari pembelian tercatat utang</small></article>
      </div>

      {kosong && <div className="banner-sukses">
        Belum ada data nyata. Urutan pagi: catat pembelian di tab Stok, tetapkan Harga,
        buka Shift, lalu jualan di Kasir — angka di sini terisi sendiri.</div>}

      <h3>Laporan harian per komoditas</h3>
      {terlaris.length === 0 ? <p>Belum ada penjualan hari ini.</p> :
        terlaris.map(([nama, k]) => (
          <p key={nama} className="angka" style={{ margin: '6px 0' }}>
            <strong>{nama}</strong> · terjual {+k.qty.toFixed(2)} {k.satuan} · omzet {rp(k.omzet)}
            {k.modal > 0 && <> · modal {rp(k.modal)} · margin {rp(k.omzet - k.modal)}</>}
          </p>))}
      <p><small>Omzet dipisah dari kas: kasbon menambah omzet dan piutang, bukan kas shift.
        Margin dihitung dari modal FIFO batch yang benar-benar keluar.</small></p>
    </section>
  );
}
