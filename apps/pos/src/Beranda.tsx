import { useEffect, useState } from 'react';
import { db, piutangPerPelanggan, shiftAktif, type Batch, type Shift, type Susut, type Transaksi } from './db';
import { KATALOG } from './katalog';
import { Banner, PanahDetail, Skeleton, rp } from './ui';
import type { Tab } from './App';

const hariIni = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();
const NAMA_HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export default function Beranda({ onKeTab }: { onKeTab: (t: Tab) => void }) {
  const [trx, setTrx] = useState<Transaksi[] | null>(null);
  const [batch, setBatch] = useState<Batch[]>([]);
  const [susut, setSusut] = useState<Susut[]>([]);
  const [shift, setShift] = useState<Shift | undefined>();
  const [antrean, setAntrean] = useState(0);
  const [piutangNyata, setPiutangNyata] = useState(0);
  const [galat, setGalat] = useState('');

  function muat() {
    setGalat('');
    Promise.all([
      db.transaksi.toArray().then(setTrx),
      db.batch.toArray().then(setBatch),
      db.susut.toArray().then(setSusut),
      shiftAktif().then(setShift),
      db.outbox.count().then(setAntrean),
      piutangPerPelanggan().then(r => setPiutangNyata(r.reduce((a, x) => a + x.piutang, 0))),
    ]).catch(() => setGalat('Data beranda gagal dimuat dari perangkat.'));
  }
  useEffect(muat, []);

  if (trx === null) return (
    <section className="harga">
      <h2>Beranda</h2>
      {galat
        ? <Banner jenis="error">{galat}<button className="chip" onClick={muat}>Coba lagi</button></Banner>
        : <Skeleton jumlah={6} />}
    </section>);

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

  // Grafik 7 hari: pill hijau pekan ini vs arsir pekan lalu (hari yang sama)
  const omzetPada = (geserHari: number) => {
    const d = new Date(); d.setDate(d.getDate() - geserHari);
    return trx.filter(t => new Date(t.dibuatPada).toDateString() === d.toDateString())
      .reduce((a, t) => a + t.total, 0);
  };
  const grafik = Array.from({ length: 7 }, (_, i) => {
    const geser = 6 - i;
    const d = new Date(); d.setDate(d.getDate() - geser);
    return { label: NAMA_HARI[d.getDay()], ini: omzetPada(geser), lalu: omzetPada(geser + 7) };
  });
  const maksGrafik = Math.max(1, ...grafik.flatMap(g => [g.ini, g.lalu]));
  const adaGrafik = grafik.some(g => g.ini > 0 || g.lalu > 0);

  const tileStat = (label: string, nilai: string, kecil: string, tab: Tab) => (
    <button className="tile" onClick={() => onKeTab(tab)} aria-label={`${label}: ${nilai}. Buka detail`}>
      <span className="tile-kepala"><span className="label">{label}</span>
        <PanahDetail label={`Buka ${label}`} /></span>
      <strong className="nilai">{nilai}</strong>
      <small>{kecil}</small>
    </button>
  );

  return (
    <section className="harga">
      <h2>Beranda</h2>
      {galat && <Banner jenis="error">{galat}
        <button className="chip" onClick={muat}>Coba lagi</button></Banner>}
      <div className="bento">
        <article className="tile tile-hero">
          <span className="label terang">Omzet hari ini</span>
          <strong className="nilai-hero">{rp(omzet)}</strong>
          <span>{hari.length} transaksi{margin !== null
            ? ` · margin kotor ${margin.toFixed(1).replace('.', ',')}%` : ' · margin muncul setelah stok batch tercatat'}</span>
          <small>{shift ? `Shift ${shift.kasir} berjalan` : 'Shift belum dibuka'} · antrean sinkron {antrean}</small>
        </article>
        {tileStat('Tunai masuk', rp(tunai), `${hari.filter(t => t.cara === 'tunai').length} transaksi tunai`, 'shift')}
        {tileStat('Kasbon (piutang)', rp(piutangNyata), `baru hari ini ${rp(kasbonBaru)} · sudah dikurangi pelunasan`, 'kasbon')}
        {tileStat('Susut hari ini', rp(nilaiSusut),
          `${susutHari.length} catatan${omzet > 0 ? ` · ${((nilaiSusut / omzet) * 100).toFixed(1).replace('.', ',')}% omzet` : ''}`, 'stok')}
        {tileStat('Belanja hari ini', rp(belanja), `${beliHari.length} batch masuk`, 'stok')}
        <article className="tile tile-lebar">
          <span className="label">Penjualan 7 hari</span>
          {adaGrafik ? <>
            <div className="grafik" role="img"
              aria-label={'Omzet 7 hari: ' + grafik.map(g => `${g.label} ${rp(g.ini)}`).join(', ')}>
              {grafik.map(g => (
                <div key={g.label + g.ini} className="grafik-kolom">
                  <div className="grafik-pasangan">
                    <div className="batang batang-lalu" title={`Pekan lalu ${rp(g.lalu)}`}
                      style={{ height: `${Math.max(6, (g.lalu / maksGrafik) * 104)}px` }} />
                    <div className="batang batang-ini" title={`${g.label} ${rp(g.ini)}`}
                      style={{ height: `${Math.max(6, (g.ini / maksGrafik) * 104)}px` }} />
                  </div>
                  <small>{g.label}</small>
                </div>
              ))}
            </div>
            <div className="legenda">
              <span><i style={{ background: 'var(--primary)' }} />Pekan ini</span>
              <span><i style={{ background: 'repeating-linear-gradient(45deg,#B9C9BC 0 3px,#EDF3EE 3px 6px)' }} />Pekan lalu</span>
            </div>
          </> : <small>Belum ada penjualan tercatat 7 hari terakhir — grafik terisi dari transaksi nyata.</small>}
        </article>
        <article className="tile tile-lebar">
          <span className="label">Terlaris hari ini</span>
          {terlaris.length === 0 ? <small>Belum ada penjualan tercatat hari ini.</small>
            : terlaris.slice(0, 3).map(([nama, k]) => (
              <div key={nama} className="baris-laporan">
                <span>{nama}<br /><small>{+k.qty.toFixed(2)} {k.satuan} terjual</small></span>
                <strong className="kanan">{rp(k.omzet)}</strong>
              </div>))}
        </article>
        {tileStat('Stok menipis', `${stokTipis.length} item`,
          stokTipis.length === 0 ? 'aman'
            : stokTipis.slice(0, 3).map(x => x.p.nama).join(', ')
              + (stokTipis.length > 3 ? ` +${stokTipis.length - 3} lainnya` : ''), 'stok')}
        {tileStat('Utang supplier', rp(utangSupplier), 'dari pembelian tercatat utang', 'stok')}
      </div>

      {kosong && <Banner>Belum ada data nyata. Urutan pagi: catat pembelian di tab Stok,
        tetapkan Harga, buka Shift, lalu jualan di Kasir — angka di sini terisi sendiri.</Banner>}

      <h3>Laporan harian per komoditas</h3>
      {terlaris.length === 0 ? <p>Belum ada penjualan hari ini.</p> :
        <article className="tile tile-lebar">
          {terlaris.map(([nama, k]) => (
            <div key={nama} className="baris-laporan">
              <span><strong>{nama}</strong><br />
                <small>terjual {+k.qty.toFixed(2)} {k.satuan}
                  {k.modal > 0 ? ` · modal ${rp(k.modal)} · margin ${rp(k.omzet - k.modal)}` : ''}</small></span>
              <strong className="kanan">{rp(k.omzet)}</strong>
            </div>))}
        </article>}
      <p><small>Omzet dipisah dari kas: kasbon menambah omzet dan piutang, bukan kas shift.
        Margin dihitung dari modal FIFO batch yang benar-benar keluar.</small></p>
    </section>
  );
}
