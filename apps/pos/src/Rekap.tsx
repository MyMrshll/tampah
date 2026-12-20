import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { eksporExcel, muatRekap, type DataRekap } from './rekap';
import { Banner, Skeleton, rp } from './ui';

const kunci = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const geser = (hari: number) => { const d = new Date(); d.setDate(d.getDate() - hari); return kunci(d); };
const tglIndo = (k: string) => new Date(k + 'T00:00:00')
  .toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

type Pilihan = 'hari' | '7' | '30' | 'bebas';

export default function Rekap() {
  const [pilihan, setPilihan] = useState<Pilihan>('7');
  const [dari, setDari] = useState(geser(6));
  const [sampai, setSampai] = useState(geser(0));
  const [data, setData] = useState<DataRekap | null>(null);
  const [galat, setGalat] = useState('');
  const [pesan, setPesan] = useState('');
  const [mengunduh, setMengunduh] = useState(false);

  function pilih(p: Pilihan) {
    setPilihan(p);
    if (p === 'hari') { setDari(geser(0)); setSampai(geser(0)); }
    if (p === '7') { setDari(geser(6)); setSampai(geser(0)); }
    if (p === '30') { setDari(geser(29)); setSampai(geser(0)); }
  }
  useEffect(() => {
    if (dari > sampai) { setGalat('Tanggal awal melewati tanggal akhir.'); return; }
    setGalat('');
    muatRekap(dari, sampai).then(setData)
      .catch(() => setGalat('Data rekap gagal dimuat dari perangkat.'));
  }, [dari, sampai]);

  async function unduh() {
    if (!data) return;
    setMengunduh(true); setPesan('');
    try {
      const berkas = await eksporExcel(data);
      setPesan(`Berkas ${berkas} diunduh.`);
    } catch { setGalat('Ekspor Excel gagal dibuat di perangkat ini.'); }
    finally { setMengunduh(false); }
  }

  const r = data?.ringkasan;
  const tile = (label: string, nilai: string, kecil: string) => (
    <article className="tile"><span className="label">{label}</span>
      <strong className="nilai">{nilai}</strong><small>{kecil}</small></article>
  );

  return (
    <section className="harga">
      <h2>Rekap</h2>
      {galat && <Banner jenis="error">{galat}</Banner>}
      {pesan && <Banner onTutup={() => setPesan('')}>{pesan}</Banner>}
      <div className="rekap-kontrol">
        <div className="chip-baris" role="group" aria-label="Rentang tanggal">
          {([['hari', 'Hari ini'], ['7', '7 hari'], ['30', '30 hari'], ['bebas', 'Rentang bebas']] as [Pilihan, string][])
            .map(([p, label]) => (
              <button key={p} className={'chip' + (pilihan === p ? ' chip-aktif' : '')}
                aria-pressed={pilihan === p} onClick={() => pilih(p)}>{label}</button>
            ))}
        </div>
        {pilihan === 'bebas' && (
          <div className="rekap-tanggal">
            <label className="label" htmlFor="rekap-dari">Dari
              <input id="rekap-dari" className="input" type="date" value={dari} max={sampai}
                onChange={e => setDari(e.target.value)} /></label>
            <label className="label" htmlFor="rekap-sampai">Sampai
              <input id="rekap-sampai" className="input" type="date" value={sampai} min={dari}
                onChange={e => setSampai(e.target.value)} /></label>
          </div>
        )}
        <button className="btn-utama sebaris-ikon" onClick={unduh} disabled={!data || mengunduh}>
          <Download size={18} /> {mengunduh ? 'Membuat berkas…' : 'Ekspor Excel'}
        </button>
      </div>
      <p className="rekap-periode">Periode {tglIndo(dari)} — {tglIndo(sampai)} · data dari perangkat ini, ekspor bekerja offline.</p>

      {!data || !r ? <Skeleton jumlah={6} /> : <>
        <div className="bento">
          <article className="tile tile-hero">
            <span className="label terang">Omzet periode</span>
            <strong className="nilai-hero">{rp(r.omzet)}</strong>
            <span>{r.transaksi} transaksi{r.marginPersen !== null
              ? ` · margin kotor ${rp(r.margin)} (${r.marginPersen.toFixed(1).replace('.', ',')}%)`
              : ' · margin muncul setelah stok batch tercatat'}</span>
          </article>
          {tile('Kas masuk', rp(r.kasMasuk), `tunai ${rp(r.tunai)} + pelunasan ${rp(r.pelunasan)}`)}
          {tile('Kasbon baru', rp(r.kasbonBaru), `piutang berjalan ${rp(r.piutangBerjalan)}`)}
          {tile('Pembelian', rp(r.pembelian), `utang supplier periode ${rp(r.pembelianUtang)}`)}
          {tile('Susut / rusak', rp(r.susut), 'nilai modal FIFO')}
        </div>

        {data.trx.length === 0 && data.batch.length === 0 ? (
          <div className="kosong-kotak">
            <strong>Belum ada data pada periode ini.</strong>
            <p>Transaksi, pembelian, dan kasbon yang tercatat akan muncul di rekap dan berkas Excel.</p>
          </div>
        ) : <>
          <article className="tile tile-lebar rekap-tabel-tile">
            <span className="label">Per hari</span>
            <div className="rekap-gulir"><table className="rekap-tabel">
              <thead><tr><th>Tanggal</th><th>Omzet</th><th>Trx</th><th>Tunai</th><th>Kasbon</th>
                <th>Pelunasan</th><th>Pembelian</th><th>Susut</th><th>Margin</th></tr></thead>
              <tbody>{data.harian.map(h => (
                <tr key={h.tanggal}><td>{tglIndo(h.tanggal)}</td><td>{rp(h.omzet)}</td>
                  <td>{h.transaksi}</td><td>{rp(h.tunai)}</td><td>{rp(h.kasbonBaru)}</td>
                  <td>{rp(h.pelunasan)}</td><td>{rp(h.pembelian)}</td><td>{rp(h.susut)}</td>
                  <td>{rp(h.margin)}</td></tr>
              ))}</tbody>
            </table></div>
          </article>

          <article className="tile tile-lebar rekap-tabel-tile">
            <span className="label">Per komoditas</span>
            {data.komoditas.length === 0 ? <p>Belum ada penjualan pada periode ini.</p> : (
              <div className="rekap-gulir"><table className="rekap-tabel">
                <thead><tr><th>Komoditas</th><th>Qty</th><th>Omzet</th><th>Modal</th><th>Margin</th></tr></thead>
                <tbody>{data.komoditas.map(k => (
                  <tr key={k.nama}><td>{k.nama}</td><td>{k.qty} {k.satuan}</td>
                    <td>{rp(k.omzet)}</td><td>{rp(k.modal)}</td><td>{rp(k.margin)}</td></tr>
                ))}</tbody>
              </table></div>
            )}
          </article>

          <article className="tile tile-lebar rekap-tabel-tile">
            <span className="label">Transaksi terakhir</span>
            {data.trx.length === 0 ? <p>Belum ada transaksi pada periode ini.</p> : (
              <div className="rekap-gulir"><table className="rekap-tabel">
                <thead><tr><th>Waktu</th><th>Cara</th><th>Item</th><th>Total</th></tr></thead>
                <tbody>{[...data.trx].reverse().slice(0, 20).map(t => (
                  <tr key={t.id}>
                    <td>{new Date(t.dibuatPada).toLocaleString('id-ID',
                      { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                    <td>{t.cara}{t.pelanggan ? ` · ${t.pelanggan}` : ''}</td>
                    <td>{t.item.map(i => `${i.nama} ${i.qty} ${i.satuan}`).join('; ')}</td>
                    <td>{rp(t.total)}</td></tr>
                ))}</tbody>
              </table></div>
            )}
            {data.trx.length > 20 &&
              <small>Menampilkan 20 terakhir dari {data.trx.length}; semua ada di berkas Excel.</small>}
          </article>

          <p className="rekap-periode">
            Kasbon/piutang, pembelian/stok, susut, dan shift periode ini ikut di berkas Excel
            (sheet Kasbon, Pembelian, Shift).
          </p>
        </>}
      </>}
    </section>
  );
}
