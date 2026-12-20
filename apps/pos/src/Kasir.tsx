import { useEffect, useMemo, useState } from 'react';
import { KATALOG, KATEGORI, type Produk } from './katalog';
import { db, piutangPerPelanggan, shiftAktif, simpanTransaksi, type Shift, type Transaksi } from './db';

interface Baris { produk: Produk; qty: number; subtotal: number }
const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const bulat100 = (n: number) => Math.round(n / 100) * 100;

export default function Kasir() {
  const [cari, setCari] = useState('');
  const [kategori, setKategori] = useState(KATEGORI[0]);
  const [keranjang, setKeranjang] = useState<Baris[]>([]);
  const [parkir, setParkir] = useState<Baris[][]>([]);
  const [dipilih, setDipilih] = useState<Produk | null>(null);
  const [qty, setQty] = useState(0);
  const [layar, setLayar] = useState<'kasir' | 'keranjang' | 'tunai' | 'kasbon' | 'selesai'>('kasir');
  const [dibayar, setDibayar] = useState(0);
  const [pelanggan, setPelanggan] = useState<{ id: string; nama: string; piutang: number; limit: number } | null>(null);
  const [daftarPelanggan, setDaftarPelanggan] = useState<{ id: string; nama: string; piutang: number; limit: number }[]>([]);
  useEffect(() => { piutangPerPelanggan().then(setDaftarPelanggan); }, [layar]);
  const [pesan, setPesan] = useState('');
  const [hargaTerap, setHargaTerap] = useState<Record<string, number>>({});
  useEffect(() => { db.harga.toArray().then(rows =>
    setHargaTerap(Object.fromEntries(rows.map(r => [r.produkId, r.harga])))); }, []);
  const katalog = KATALOG.map(p => ({ ...p, harga: hargaTerap[p.id] ?? p.harga }));
  const [shift, setShift] = useState<Shift | undefined>();
  useEffect(() => { shiftAktif().then(setShift); }, []);

  const tampil = useMemo(() => katalog.filter(p =>
    (cari ? p.nama.toLowerCase().includes(cari.toLowerCase())
          : kategori === 'Sering dibeli' ? p.sering : p.kategori === kategori)), [cari, kategori, hargaTerap]);

  const subtotal = keranjang.reduce((a, b) => a + b.subtotal, 0);
  const total = bulat100(subtotal);

  function bukaProduk(p: Produk) { setDipilih(p); setQty(p.satuan === 'kg' ? 0.25 : 1); }
  function tambah() {
    if (!dipilih || qty <= 0) return;
    const sub = bulat100(dipilih.harga * qty);
    setKeranjang(k => [...k, { produk: dipilih, qty, subtotal: sub }]);
    setDipilih(null);
  }
  async function selesaikan(cara: 'tunai' | 'kasbon') {
    const t: Transaksi = {
      id: crypto.randomUUID(), dibuatPada: new Date().toISOString(), cara, total, shiftId: shift?.id,
      pelanggan: cara === 'kasbon' ? pelanggan?.nama : undefined,
      pelangganId: cara === 'kasbon' ? pelanggan?.id : undefined,
      dibayar: cara === 'tunai' ? dibayar : undefined,
      kembalian: cara === 'tunai' ? dibayar - total : undefined,
      item: keranjang.map(b => ({ nama: b.produk.nama, qty: b.qty, satuan: b.produk.satuan,
        hargaSatuan: b.produk.harga, subtotal: b.subtotal })),
    };
    await simpanTransaksi(t);
    setPesan(cara === 'tunai'
      ? `Transaksi tersimpan. Kembalian ${rp(dibayar - total)}.`
      : `Kasbon ${pelanggan?.nama} tercatat ${rp(total)} (kas shift tidak bertambah).`);
    setKeranjang([]); setDibayar(0); setPelanggan(null); setLayar('selesai');
  }

  if (layar === 'selesai') return (
    <section className="panel-tengah">
      <div style={{ fontSize: 56 }}>✅</div><h2>{pesan}</h2>
      <p>Tersimpan offline dan masuk antrean sinkronisasi.</p>
      <button className="btn-tunai lebar" onClick={() => setLayar('kasir')}>Transaksi berikutnya</button>
    </section>);

  if (layar === 'tunai') return (
    <section className="panel">
      <h2>Bayar tunai</h2>
      <div className="label">Total bayar</div>
      <div className="total-besar angka">{rp(total)}</div>
      <div className="chip-baris">
        {[total, 10000, 20000, 50000, 100000].filter((v, i, a) => a.indexOf(v) === i && v >= total)
          .map(v => <button key={v} className="chip" onClick={() => setDibayar(v)}>
            {v === total ? 'Uang pas' : rp(v)}</button>)}
      </div>
      <input className="input angka" type="number" inputMode="numeric" placeholder="Nominal lain"
        value={dibayar || ''} onChange={e => setDibayar(Number(e.target.value))} />
      <div className="label">Kembalian</div>
      <div className="total-besar angka" style={{ color: dibayar >= total ? 'var(--primary)' : 'var(--danger)' }}>
        {rp(Math.max(0, dibayar - total))}</div>
      <button className="btn-tunai lebar" disabled={dibayar < total} onClick={() => selesaikan('tunai')}>
        Selesai</button>
      <button className="btn-ghost lebar" onClick={() => setLayar('keranjang')}>Kembali</button>
    </section>);

  if (layar === 'kasbon') return (
    <section className="panel">
      <h2>Kasbon — pilih pelanggan</h2>
      <div className="total-besar angka">{rp(total)}</div>
      {daftarPelanggan.length === 0 && <p>Belum ada pelanggan. Tambahkan dulu di tab Kasbon.</p>}
      {daftarPelanggan.map(p => {
        const sisa = p.limit - p.piutang; const lewat = total > sisa;
        return <button key={p.id} className="baris-pelanggan" disabled={lewat}
          onClick={() => setPelanggan(p)}
          style={{ outline: pelanggan?.id === p.id ? '3px solid var(--accent-kasbon)' : 'none' }}>
          <span><strong>{p.nama}</strong><br />
            <small>Piutang {rp(p.piutang)} · sisa limit {rp(sisa)}{lewat ? ' · melebihi limit' : ''}</small></span>
        </button>;
      })}
      <button className="btn-kasbon lebar" disabled={!pelanggan} onClick={() => selesaikan('kasbon')}>
        Catat kasbon</button>
      <button className="btn-ghost lebar" onClick={() => setLayar('keranjang')}>Kembali</button>
    </section>);

  return (
    <div className="kasir">
      <div className="kasir-kiri">
        {!shift && <div className="banner-sukses" style={{ background: '#FEF3C7' }}>
          Shift belum dibuka — buka di tab Shift sebelum menerima pembayaran.</div>}
        {shift && <p className="label">Shift {shift.kasir} · dibuka {new Date(shift.dibukaPada).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</p>}
        <input className="input" placeholder="⌕ Cari cabai, kangkung, tomat…" value={cari}
          onChange={e => setCari(e.target.value)} />
        <div className="chip-baris">
          {KATEGORI.map(k => <button key={k} className={'chip' + (kategori === k && !cari ? ' aktif' : '')}
            onClick={() => { setKategori(k); setCari(''); }}>{k}</button>)}
        </div>
        {parkir.length > 0 && <div className="chip-baris">
          {parkir.map((p, i) => <button key={i} className="chip" onClick={() => {
            setKeranjang(p); setParkir(parkir.filter((_, j) => j !== i)); }}>
            ▶ Parkir {i + 1} · {rp(bulat100(p.reduce((a, b) => a + b.subtotal, 0)))}</button>)}
        </div>}
        <div className="grid-produk">
          {tampil.map(p => (
            <button key={p.id} className="kartu-produk" disabled={p.habis} onClick={() => bukaProduk(p)}>
              <span className="ikon">{p.ikon}</span>
              <span className="nama">{p.nama}</span>
              <span className="harga angka">{rp(p.harga)}/{p.satuan}</span>
            </button>))}
          {tampil.length === 0 && <p>Tidak ada produk yang cocok.</p>}
        </div>
      </div>

      <aside className={'keranjang' + (layar === 'keranjang' ? ' terbuka' : '')}>
        <div className="keranjang-kepala">
          <strong>Keranjang</strong>
          <button className="btn-ghost kecil" disabled={!keranjang.length}
            onClick={() => { setParkir([...parkir, keranjang]); setKeranjang([]); setLayar('kasir'); }}>
            Parkir transaksi</button>
        </div>
        <div className="keranjang-isi">
          {keranjang.length === 0 && <p style={{ opacity: .8 }}>Belum ada item. Ketuk produk untuk menambah.</p>}
          {keranjang.map((b, i) => (
            <button key={i} className="baris-keranjang" title="Ketuk untuk hapus"
              onClick={() => setKeranjang(keranjang.filter((_, j) => j !== i))}>
              <span>{b.produk.ikon} {b.produk.nama}<br />
                <small className="angka">{b.produk.satuan === 'kg' ? `${Math.round(b.qty * 1000)} g` : `${b.qty} ${b.produk.satuan}`}
                  {' × '}{rp(b.produk.harga)}/{b.produk.satuan}</small></span>
              <strong className="angka">{rp(b.subtotal)}</strong>
            </button>))}
        </div>
        <div className="keranjang-kaki">
          <div className="label">Total bayar</div>
          <div className="total-besar angka">{rp(total)}</div>
          <div className="tombol-bayar">
            <button className="btn-tunai" disabled={!keranjang.length || !shift}
              onClick={() => { setDibayar(total); setLayar('tunai'); }}>Tunai</button>
            <button className="btn-kasbon" disabled={!keranjang.length || !shift}
              onClick={() => setLayar('kasbon')}>Kasbon</button>
          </div>
          <button className="btn-ghost lebar hanya-ponsel" onClick={() => setLayar('kasir')}>Tutup</button>
        </div>
      </aside>

      <button className="bar-keranjang" onClick={() => setLayar('keranjang')}>
        <span>🧺 {keranjang.length} item</span>
        <strong className="angka">{rp(total)}</strong><span>Bayar →</span>
      </button>

      {dipilih && (
        <div className="sheet-latar" onClick={() => setDipilih(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <h2>{dipilih.ikon} {dipilih.nama}</h2>
            <p className="angka">{rp(dipilih.harga)}/{dipilih.satuan}</p>
            <div className="chip-baris">
              {(dipilih.satuan === 'kg' ? [0.1, 0.25, 0.5, 1] : [1, 2, 3, 5, 10]).map(v =>
                <button key={v} className={'chip' + (qty === v ? ' aktif' : '')} onClick={() => setQty(v)}>
                  {dipilih.satuan === 'kg' ? (v < 1 ? `${v * 1000} g` : '1 kg') : v}</button>)}
            </div>
            <label className="label">{dipilih.satuan === 'kg' ? 'Berat timbangan (gram)' : `Jumlah (${dipilih.satuan})`}</label>
            <input className="input angka" type="number" inputMode="decimal"
              value={dipilih.satuan === 'kg' ? Math.round(qty * 1000) : qty}
              onChange={e => setQty(dipilih.satuan === 'kg'
                ? Number(e.target.value) / 1000 : Number(e.target.value))} />
            <div className="total-besar angka">{rp(bulat100(dipilih.harga * qty))}</div>
            <button className="btn-tunai lebar" disabled={qty <= 0} onClick={tambah}>Tambah ke keranjang</button>
          </div>
        </div>)}
    </div>
  );
}
