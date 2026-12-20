import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Minus, Plus, Search, ShoppingBasket, Trash2, X } from 'lucide-react';
import { KATALOG, KATEGORI, type Produk } from './katalog';
import { db, piutangPerPelanggan, shiftAktif, simpanTransaksi, type Shift, type Transaksi } from './db';
import { Banner, KepalaSheet, rp } from './ui';
import type { Tab } from './App';

interface Baris { produk: Produk; qty: number; subtotal: number }
const bulat100 = (n: number) => Math.round(n / 100) * 100;
// Pembeda komoditas beremoji kembar (P1-2)
const PEMBEDA: Record<string, string> = {
  'cabai-merah': 'merah', 'cabai-rawit': 'rawit', 'kangkung': 'kangkung', 'sawi': 'sawi',
  'bayam': 'bayam', 'kemangi': 'kemangi', 'lengkuas': 'L', 'jahe': 'J', 'kunyit': 'K',
};

export default function Kasir({ onKeTab }: { onKeTab: (t: Tab) => void }) {
  const [cari, setCari] = useState('');
  const [kategori, setKategori] = useState(KATEGORI[0]);
  const [keranjang, setKeranjang] = useState<Baris[]>([]);
  const [parkir, setParkir] = useState<Baris[][]>([]);
  const [dipilih, setDipilih] = useState<Produk | null>(null);
  const [qty, setQty] = useState(0);
  const [layar, setLayar] = useState<'kasir' | 'keranjang' | 'tunai' | 'kasbon'>('kasir');
  const [dibayar, setDibayar] = useState(0);
  const [pelanggan, setPelanggan] = useState<{ id: string; nama: string; piutang: number; limit: number } | null>(null);
  const [konfirmasiKasbon, setKonfirmasiKasbon] = useState(false);
  const [daftarPelanggan, setDaftarPelanggan] = useState<{ id: string; nama: string; piutang: number; limit: number }[]>([]);
  const [galatMuat, setGalatMuat] = useState('');
  useEffect(() => { piutangPerPelanggan().then(setDaftarPelanggan).catch(() => setGalatMuat('Daftar pelanggan kasbon gagal dimuat dari perangkat.')); }, [layar]);
  const [toast, setToast] = useState<{ teks: string; urungkan?: () => void } | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const [hargaTerap, setHargaTerap] = useState<Record<string, number>>({});
  useEffect(() => { db.harga.toArray().then(rows =>
    setHargaTerap(Object.fromEntries(rows.map(r => [r.produkId, r.harga])))).catch(() => setGalatMuat('Harga terapan gagal dimuat. Harga yang tampil bisa jadi harga katalog, periksa tab Harga.')); }, []);
  const katalog = KATALOG.map(p => ({ ...p, harga: hargaTerap[p.id] ?? p.harga }));
  const [shift, setShift] = useState<Shift | null | undefined>(undefined); // undefined = memuat
  useEffect(() => { shiftAktif().then(s => setShift(s ?? null)).catch(() => setShift(null)); }, []);
  const [editBaris, setEditBaris] = useState<number | null>(null);

  const tampil = useMemo(() => katalog.filter(p =>
    (cari ? p.nama.toLowerCase().includes(cari.toLowerCase())
          : kategori === 'Sering dibeli' ? p.sering : p.kategori === kategori)), [cari, kategori, hargaTerap]);

  const subtotal = keranjang.reduce((a, b) => a + b.subtotal, 0);
  const total = bulat100(subtotal);

  function tampilToast(teks: string, urungkan?: () => void) {
    window.clearTimeout(toastTimer.current);
    setToast({ teks, urungkan });
    toastTimer.current = window.setTimeout(() => setToast(null), 5000);
  }
  function bukaProduk(p: Produk) { setDipilih(p); setQty(p.satuan === 'kg' ? 0.25 : 1); }
  function tambah() {
    if (!dipilih || qty <= 0) return;
    const sub = bulat100(dipilih.harga * qty);
    setKeranjang(k => [...k, { produk: dipilih, qty, subtotal: sub }]);
    tampilToast(`${dipilih.nama} ditambah ke keranjang.`);
    setDipilih(null);
  }
  function hapusBaris(i: number) {
    const lama = keranjang;
    setKeranjang(keranjang.filter((_, j) => j !== i));
    setEditBaris(null);
    tampilToast(`${lama[i].produk.nama} dihapus dari keranjang.`, () => setKeranjang(lama));
  }
  function ubahQtyBaris(i: number, delta: number) {
    setKeranjang(k => k.map((b, j) => {
      if (j !== i) return b;
      const langkah = b.produk.satuan === 'kg' ? 0.05 : 1;
      const q = Math.max(langkah, +(b.qty + delta * langkah).toFixed(3));
      return { ...b, qty: q, subtotal: bulat100(b.produk.harga * q) };
    }));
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
    tampilToast(cara === 'tunai'
      ? `Tersimpan. Kembalian ${rp(dibayar - total)}.`
      : `Kasbon ${pelanggan?.nama} tercatat ${rp(total)} (kas shift tidak bertambah).`);
    setKeranjang([]); setDibayar(0); setPelanggan(null); setKonfirmasiKasbon(false);
    setLayar('kasir'); // langsung siap transaksi berikut (P1-4)
  }

  const elemenToast = toast && (
    <div className="toast" role="status">
      <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
        <CheckCircle2 size={20} />{toast.teks}
      </span>
      {toast.urungkan && <button onClick={() => { toast.urungkan?.(); setToast(null); }}>
        Urungkan</button>}
    </div>
  );

  if (layar === 'tunai') return (
    <section className="panel">
      <h2>Bayar tunai</h2>
      <span className="label">Total bayar</span>
      <div className="total-besar">{rp(total)}</div>
      <div className="chip-baris" role="group" aria-label="Nominal diterima">
        {[total, 10000, 20000, 50000, 100000].filter((v, i, a) => a.indexOf(v) === i && v >= total)
          .map(v => <button key={v} className={'chip' + (dibayar === v ? ' aktif' : '')}
            aria-pressed={dibayar === v} onClick={() => setDibayar(v)}>
            {v === total ? 'Uang pas' : rp(v)}</button>)}
      </div>
      <label className="label" htmlFor="nominal-lain">Nominal lain (Rp)</label>
      <input id="nominal-lain" className="input" type="number" inputMode="numeric"
        placeholder="Ketik nominal diterima" value={dibayar || ''}
        onChange={e => setDibayar(Number(e.target.value))} />
      <span className="label">Kembalian</span>
      <div className="total-besar" style={{ color: dibayar >= total && total > 0 ? 'var(--primary)' : 'var(--danger-ink)' }}>
        {rp(Math.max(0, dibayar - total))}</div>
      {dibayar > 0 && dibayar < total &&
        <Banner jenis="peringatan">Uang diterima kurang {rp(total - dibayar)}.</Banner>}
      <button className="btn-tunai lebar" disabled={dibayar < total || total === 0}
        onClick={() => selesaikan('tunai')}>Selesai — terima tunai</button>
      <button className="btn-ghost lebar" onClick={() => setLayar('keranjang')}>Kembali</button>
      {elemenToast}
    </section>);

  if (layar === 'kasbon') return (
    <section className="panel">
      <h2>Kasbon — pilih pelanggan</h2>
      <div className="total-besar">{rp(total)}</div>
      {daftarPelanggan.length === 0 &&
        <Banner jenis="peringatan">Belum ada pelanggan. Tambahkan dulu di tab Kasbon.
          <button className="chip" onClick={() => onKeTab('kasbon')}>Ke Kasbon</button></Banner>}
      {daftarPelanggan.map(p => {
        const sisa = p.limit - p.piutang; const lewat = total > sisa;
        return <button key={p.id} className="baris-pelanggan" disabled={lewat}
          aria-pressed={pelanggan?.id === p.id}
          onClick={() => { setPelanggan(p); setKonfirmasiKasbon(false); }}
          style={{ outline: pelanggan?.id === p.id ? '3px solid var(--accent-kasbon)' : 'none' }}>
          <span><strong>{p.nama}</strong><br />
            <small>Piutang {rp(p.piutang)} · sisa limit {rp(sisa)}{lewat ? ' · melebihi limit' : ''}</small></span>
        </button>;
      })}
      {pelanggan && !konfirmasiKasbon &&
        <button className="btn-kasbon lebar" onClick={() => setKonfirmasiKasbon(true)}>
          Catat kasbon {pelanggan.nama}</button>}
      {pelanggan && konfirmasiKasbon && <>
        <Banner jenis="peringatan">Catat kasbon {rp(total)} untuk {pelanggan.nama}?
          Piutang menjadi {rp(pelanggan.piutang + total)}.</Banner>
        <button className="btn-kasbon lebar" onClick={() => selesaikan('kasbon')}>
          Ya, catat kasbon</button>
        <button className="btn-ghost lebar" onClick={() => setKonfirmasiKasbon(false)}>Batal</button>
      </>}
      <button className="btn-ghost lebar" onClick={() => setLayar('keranjang')}>Kembali</button>
      {elemenToast}
    </section>);

  const barisEdit = editBaris !== null ? keranjang[editBaris] : null;

  return (
    <div className="kasir">
      <div className="kasir-kiri">
        {galatMuat && <Banner jenis="error">{galatMuat}</Banner>}
        {shift === undefined && <p className="memuat-teks">Memuat shift…</p>}
        {shift === null && (
          <button className="banner banner-peringatan" style={{ width: '100%', textAlign: 'left' }}
            onClick={() => onKeTab('shift')}>
            <span>Shift belum dibuka — pembayaran nonaktif.</span>
            <strong>Buka shift sekarang →</strong>
          </button>)}
        {shift && <p className="label">Shift {shift.kasir} · dibuka {new Date(shift.dibukaPada).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</p>}
        <div className="cari-bungkus">
          <input className="input" placeholder="Cari cabai, kangkung, tomat…" value={cari}
            aria-label="Cari produk" onChange={e => setCari(e.target.value)} />
          {cari && <button className="cari-hapus" aria-label="Hapus pencarian"
            onClick={() => setCari('')}><X size={20} /></button>}
        </div>
        <div className="chip-baris" role="group" aria-label="Kategori">
          {KATEGORI.map(k => <button key={k} className={'chip' + (kategori === k && !cari ? ' aktif' : '')}
            aria-pressed={kategori === k && !cari}
            onClick={() => { setKategori(k); setCari(''); }}>{k}</button>)}
        </div>
        {parkir.length > 0 && <div className="chip-baris">
          {parkir.map((p, i) => <button key={i} className="chip" onClick={() => {
            setKeranjang(p); setParkir(parkir.filter((_, j) => j !== i)); }}>
            Parkir: {p[0]?.produk.nama} +{Math.max(0, p.length - 1)} item · {rp(bulat100(p.reduce((a, b) => a + b.subtotal, 0)))}</button>)}
        </div>}
        <div className="grid-produk">
          {tampil.map(p => (
            <button key={p.id} className="kartu-produk" disabled={p.habis} onClick={() => bukaProduk(p)}
              aria-label={`${p.nama}, ${rp(p.harga)} per ${p.satuan}${p.habis ? ', habis' : ''}`}>
              {p.habis ? <span className="label-habis">Habis</span>
                : PEMBEDA[p.id] && <span className="pembeda">{PEMBEDA[p.id]}</span>}
              <span className="ikon" aria-hidden="true">{p.ikon}</span>
              <span className="nama">{p.nama}</span>
              <span className="harga">{rp(p.harga)}/{p.satuan}</span>
            </button>))}
          {tampil.length === 0 && (
            <div className="kosong-aksi">
              <Search size={28} aria-hidden="true" />
              <p>Tidak ada produk yang cocok dengan “{cari}”.</p>
              <button className="chip" onClick={() => setCari('')}>Hapus pencarian</button>
            </div>)}
        </div>
      </div>

      <aside className={'keranjang' + (layar === 'keranjang' ? ' terbuka' : '')} aria-label="Keranjang">
        <div className="keranjang-kepala">
          <strong style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
            <ShoppingBasket size={20} /> Keranjang</strong>
          <button className="btn-ghost kecil" disabled={!keranjang.length}
            onClick={() => { setParkir([...parkir, keranjang]); setKeranjang([]); setLayar('kasir'); }}>
            Parkir transaksi</button>
        </div>
        <div className="keranjang-isi">
          {keranjang.length === 0 && <p style={{ opacity: .85 }}>Belum ada item. Ketuk produk untuk menambah.</p>}
          {keranjang.map((b, i) => (
            <button key={i} className="baris-keranjang" onClick={() => setEditBaris(i)}
              aria-label={`Ubah ${b.produk.nama}`}>
              <span>{b.produk.ikon} {b.produk.nama}<br />
                <small>{b.produk.satuan === 'kg' ? `${Math.round(b.qty * 1000)} g` : `${b.qty} ${b.produk.satuan}`}
                  {' × '}{rp(b.produk.harga)}/{b.produk.satuan} · ketuk untuk ubah</small></span>
              <strong>{rp(b.subtotal)}</strong>
            </button>))}
        </div>
        <div className="keranjang-kaki">
          <span className="label">Total bayar</span>
          <div className="total-besar">{rp(total)}</div>
          {!shift && keranjang.length > 0 &&
            <p style={{ color: '#FDE68A', fontWeight: 600 }}>Buka shift dulu untuk menerima pembayaran.</p>}
          <div className="tombol-bayar">
            <button className="btn-tunai" disabled={!keranjang.length || !shift}
              onClick={() => { setDibayar(0); setLayar('tunai'); }}>Tunai</button>
            <button className="btn-kasbon" disabled={!keranjang.length || !shift}
              onClick={() => setLayar('kasbon')}>Kasbon</button>
          </div>
          <button className="btn-ghost lebar hanya-ponsel" onClick={() => setLayar('kasir')}>Tutup</button>
        </div>
      </aside>

      <button className={'bar-keranjang' + (keranjang.length ? '' : ' kosong')}
        disabled={!keranjang.length} onClick={() => setLayar('keranjang')}
        aria-label={keranjang.length ? `Buka keranjang, ${keranjang.length} item, total ${rp(total)}` : 'Keranjang kosong'}>
        <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
          <ShoppingBasket size={20} /> {keranjang.length ? `${keranjang.length} item` : 'Keranjang kosong'}</span>
        <strong>{rp(total)}</strong>
        <span>{keranjang.length ? 'Bayar →' : ''}</span>
      </button>

      {dipilih && (
        <div className="sheet-latar" onClick={() => setDipilih(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={`Jumlah ${dipilih.nama}`}
            onClick={e => e.stopPropagation()}>
            <KepalaSheet judul={<>{dipilih.ikon} {dipilih.nama}</>} onTutup={() => setDipilih(null)} />
            <p>{rp(dipilih.harga)}/{dipilih.satuan}</p>
            <div className="chip-baris" role="group" aria-label="Jumlah cepat">
              {(dipilih.satuan === 'kg' ? [0.1, 0.25, 0.5, 1] : [1, 2, 3, 5, 10]).map(v =>
                <button key={v} className={'chip' + (qty === v ? ' aktif' : '')}
                  aria-pressed={qty === v} onClick={() => setQty(v)}>
                  {dipilih.satuan === 'kg' ? (v < 1 ? `${v * 1000} g` : '1 kg') : `${v} ${dipilih.satuan}`}
                  {' · '}{rp(bulat100(dipilih.harga * v))}</button>)}
            </div>
            <label className="label" htmlFor="qty-manual">
              {dipilih.satuan === 'kg' ? 'Berat timbangan (gram)' : `Jumlah (${dipilih.satuan})`}</label>
            <input id="qty-manual" className="input" type="number" inputMode="decimal"
              value={dipilih.satuan === 'kg' ? Math.round(qty * 1000) : qty}
              onChange={e => setQty(dipilih.satuan === 'kg'
                ? Number(e.target.value) / 1000 : Number(e.target.value))} />
            <div className="total-besar">{rp(bulat100(dipilih.harga * qty))}</div>
            <button className="btn-utama lebar" disabled={qty <= 0} onClick={tambah}>
              Tambah ke keranjang</button>
            <button className="btn-ghost lebar" onClick={() => setDipilih(null)}>Batal</button>
          </div>
        </div>)}

      {barisEdit && editBaris !== null && (
        <div className="sheet-latar" onClick={() => setEditBaris(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={`Ubah ${barisEdit.produk.nama}`}
            onClick={e => e.stopPropagation()}>
            <KepalaSheet judul={<>{barisEdit.produk.ikon} {barisEdit.produk.nama}</>}
              onTutup={() => setEditBaris(null)} />
            <p>{rp(barisEdit.produk.harga)}/{barisEdit.produk.satuan}</p>
            <div className="stepper">
              <button onClick={() => ubahQtyBaris(editBaris, -1)} aria-label="Kurangi jumlah">
                <Minus size={24} /></button>
              <span className="nilai-stepper">
                {barisEdit.produk.satuan === 'kg'
                  ? `${Math.round(barisEdit.qty * 1000)} g`
                  : `${barisEdit.qty} ${barisEdit.produk.satuan}`}
              </span>
              <button onClick={() => ubahQtyBaris(editBaris, 1)} aria-label="Tambah jumlah">
                <Plus size={24} /></button>
            </div>
            <div className="total-besar">{rp(barisEdit.subtotal)}</div>
            <button className="btn-utama lebar" onClick={() => setEditBaris(null)}>Selesai</button>
            <button className="btn-bahaya lebar" onClick={() => hapusBaris(editBaris)}>
              <Trash2 size={18} style={{ verticalAlign: -3 }} /> Hapus item</button>
          </div>
        </div>)}
      {elemenToast}
    </div>
  );
}
