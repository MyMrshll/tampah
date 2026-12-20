import { useEffect, useState } from 'react';
import { Crown, Delete, ShoppingBasket } from 'lucide-react';
import { db, type Pengguna } from './db';
import { Banner, Skeleton } from './ui';

export interface Sesi { id: string; nama: string; peran: 'owner' | 'kasir' }

async function hashPin(pin: string, garam: string) {
  const data = new TextEncoder().encode(`${garam}:${pin}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function buatPengguna(nama: string, peran: 'owner' | 'kasir', pin: string) {
  const garam = crypto.randomUUID();
  const p: Pengguna = { id: crypto.randomUUID(), nama, peran, garam,
    hashPin: await hashPin(pin, garam), dibuatPada: new Date().toISOString() };
  await db.pengguna.add(p);
  return p;
}

function Keypad({ pin, setPin, onSelesai }: {
  pin: string; setPin: (p: string) => void; onSelesai: () => void;
}) {
  const tekan = (d: string) => { if (pin.length < 8) setPin(pin + d); };
  return (
    <>
      <div className="titik-pin" aria-label={`PIN terisi ${pin.length} angka`}>
        {Array.from({ length: Math.max(4, pin.length) }, (_, i) => (
          <span key={i} className={i < pin.length ? 'isi' : ''} />
        ))}
      </div>
      <div className="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => (
          <button key={d} onClick={() => tekan(d)} aria-label={`Angka ${d}`}>{d}</button>
        ))}
        <button className="kosong-tombol" aria-hidden="true" tabIndex={-1} />
        <button onClick={() => tekan('0')} aria-label="Angka 0">0</button>
        <button onClick={() => setPin(pin.slice(0, -1))} aria-label="Hapus angka terakhir">
          <Delete size={26} />
        </button>
      </div>
      <button className="btn-utama lebar" disabled={pin.length < 4} onClick={onSelesai}>
        Masuk
      </button>
    </>
  );
}

export default function Auth({ onMasuk }: { onMasuk: (s: Sesi) => void }) {
  const [daftar, setDaftar] = useState<Pengguna[] | null>(null);
  const [galat, setGalat] = useState('');
  const [dipilih, setDipilih] = useState<Pengguna | null>(null);
  const [pin, setPin] = useState('');
  const [salah, setSalah] = useState(0);
  const [namaOwner, setNamaOwner] = useState('');
  const [pinOwner, setPinOwner] = useState('');
  const [pinOwnerUlang, setPinOwnerUlang] = useState('');
  const [denganKasir, setDenganKasir] = useState(false);
  const [namaKasir, setNamaKasir] = useState('');
  const [pinKasir, setPinKasir] = useState('');

  function muat() {
    setGalat('');
    db.pengguna.toArray().then(setDaftar)
      .catch(() => setGalat('Data pengguna gagal dimuat dari perangkat.'));
  }
  useEffect(muat, []);

  async function setup() {
    if (!namaOwner.trim() || pinOwner.length < 4 || pinOwner !== pinOwnerUlang) return;
    const owner = await buatPengguna(namaOwner.trim(), 'owner', pinOwner);
    if (denganKasir && namaKasir.trim() && pinKasir.length >= 4)
      await buatPengguna(namaKasir.trim(), 'kasir', pinKasir);
    onMasuk({ id: owner.id, nama: owner.nama, peran: 'owner' });
  }
  async function masuk() {
    if (!dipilih) return;
    if (await hashPin(pin, dipilih.garam) === dipilih.hashPin)
      onMasuk({ id: dipilih.id, nama: dipilih.nama, peran: dipilih.peran });
    else { setSalah(s => s + 1); setPin(''); }
  }

  if (daftar === null) return (
    <section className="auth">
      <div className="logo-besar">Tampah<i>.</i></div>
      <p className="memuat-teks">Memuat pengguna…</p>
      <Skeleton jumlah={2} />
      {galat && <Banner jenis="error">{galat}
        <button className="chip" onClick={muat}>Coba lagi</button></Banner>}
    </section>);

  if (daftar.length === 0) return (
    <section className="auth">
      <div className="logo-besar">Tampah<i>.</i></div>
      <h2>Selamat datang</h2>
      <p>Buat akun owner dulu. PIN dipakai masuk offline di perangkat ini —
        kasir tidak bisa membuka Harga Hari Ini dan laporan owner.</p>
      <label className="label" htmlFor="nama-owner">Nama owner</label>
      <input id="nama-owner" className="input" value={namaOwner}
        onChange={e => setNamaOwner(e.target.value)} autoComplete="name" />
      <label className="label" htmlFor="pin-owner">PIN owner (min. 4 angka)</label>
      <input id="pin-owner" className="input" type="password" inputMode="numeric" value={pinOwner}
        onChange={e => setPinOwner(e.target.value.replace(/\D/g, ''))} />
      <label className="label" htmlFor="pin-owner-ulang">Ulangi PIN owner</label>
      <input id="pin-owner-ulang" className="input" type="password" inputMode="numeric"
        value={pinOwnerUlang} onChange={e => setPinOwnerUlang(e.target.value.replace(/\D/g, ''))} />
      {pinOwnerUlang && pinOwner !== pinOwnerUlang &&
        <Banner jenis="error">PIN tidak sama. Periksa lagi.</Banner>}
      {!denganKasir
        ? <button className="btn-ghost lebar" onClick={() => setDenganKasir(true)}>
            + Tambah kasir sekarang (opsional)</button>
        : <>
            <h3>Kasir</h3>
            <label className="label" htmlFor="nama-kasir">Nama kasir</label>
            <input id="nama-kasir" className="input" value={namaKasir}
              onChange={e => setNamaKasir(e.target.value)} />
            <label className="label" htmlFor="pin-kasir">PIN kasir (min. 4 angka)</label>
            <input id="pin-kasir" className="input" type="password" inputMode="numeric" value={pinKasir}
              onChange={e => setPinKasir(e.target.value.replace(/\D/g, ''))} />
            <button className="btn-ghost lebar" onClick={() => setDenganKasir(false)}>
              Lewati kasir, tambah nanti</button>
          </>}
      <button className="btn-utama lebar"
        disabled={!namaOwner.trim() || pinOwner.length < 4 || pinOwner !== pinOwnerUlang}
        onClick={setup}>Buat akun &amp; masuk</button>
    </section>);

  return (
    <section className="auth">
      <div className="logo-besar">Tampah<i>.</i></div>
      <h2>Masuk</h2>
      <p>Pilih pengguna, lalu masukkan PIN. Berfungsi penuh offline.</p>
      {daftar.map(p => (
        <button key={p.id} className="baris-pelanggan pengguna-pilih"
          style={{ outline: dipilih?.id === p.id ? '3px solid var(--primary)' : 'none' }}
          aria-pressed={dipilih?.id === p.id}
          onClick={() => { setDipilih(p); setPin(''); setSalah(0); }}>
          <span className="avatar-peran">
            {p.peran === 'owner' ? <Crown size={22} /> : <ShoppingBasket size={22} />}
          </span>
          <span><strong>{p.nama}</strong><br /><small>{p.peran}</small></span>
        </button>))}
      {dipilih && <>
        <p className="label" style={{ textAlign: 'center' }}>PIN {dipilih.nama}</p>
        {salah > 0 && <Banner jenis="error">PIN salah ({salah}×). Coba lagi.</Banner>}
        <Keypad pin={pin} setPin={setPin} onSelesai={masuk} />
      </>}
    </section>);
}
