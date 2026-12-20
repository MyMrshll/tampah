import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Crown, Delete, NotebookText, ShoppingBasket, Sunrise, WifiOff } from 'lucide-react';
import { db, type Pengguna } from './db';
import { Banner, Skeleton } from './ui';

export interface Sesi { id: string; nama: string; peran: 'owner' | 'kasir' }

// PIN: PBKDF2-HMAC-SHA256 210.000 iterasi, garam acak 16 byte.
// Format hashPin: pbkdf2$<iterasi>$<garamHex>$<hashHex>.
// Hash lama SHA-256+salt tetap bisa masuk sekali lalu dimigrasi otomatis.
const ITERASI = 210000;
const keHex = (b: Uint8Array) => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const dariHex = (h: string) => new Uint8Array(h.match(/.{2}/g)!.map(x => parseInt(x, 16)));
async function pbkdf2(pin: string, garam: Uint8Array, iterasi: number) {
  const kunci = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bit = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: garam as BufferSource, iterations: iterasi }, kunci, 256);
  return keHex(new Uint8Array(bit));
}
async function hashPinBaru(pin: string) {
  const garam = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITERASI}$${keHex(garam)}$${await pbkdf2(pin, garam, ITERASI)}`;
}
function samaAman(a: string, b: string) {
  if (a.length !== b.length) return false;
  let beda = 0;
  for (let i = 0; i < a.length; i++) beda |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return beda === 0;
}
async function verifikasiPin(pin: string, p: Pengguna): Promise<boolean> {
  if (p.hashPin.startsWith('pbkdf2$')) {
    const [, iter, garamHex, hash] = p.hashPin.split('$');
    return samaAman(await pbkdf2(pin, dariHex(garamHex), Number(iter)), hash);
  }
  const data = new TextEncoder().encode(`${p.garam}:${pin}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  const lama = keHex(new Uint8Array(buf));
  if (!samaAman(lama, p.hashPin)) return false;
  await db.pengguna.update(p.id, { hashPin: await hashPinBaru(pin) }); // migrasi
  return true;
}
// Lockout lokal per pengguna: 5× salah -> kunci 30 dtk, berlipat maks 15 mnt.
interface Kunci { gagal: number; sampai: number }
const bacaKunci = (id: string): Kunci => {
  try { return JSON.parse(localStorage.getItem(`tampah-kunci-${id}`) ?? '{"gagal":0,"sampai":0}'); }
  catch { return { gagal: 0, sampai: 0 }; }
};
const tulisKunci = (id: string, k: Kunci) =>
  localStorage.setItem(`tampah-kunci-${id}`, JSON.stringify(k));
async function buatPengguna(nama: string, peran: 'owner' | 'kasir', pin: string) {
  const p: Pengguna = { id: crypto.randomUUID(), nama, peran, garam: '',
    hashPin: await hashPinBaru(pin), dibuatPada: new Date().toISOString() };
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

// Mark T versi terang untuk panel hijau tua (batang krem agar kontras).
function MarkT() {
  return (
    <svg className="auth-mark" viewBox="0 0 512 512" aria-hidden="true">
      <path d="M96 150 Q256 205 416 150 L416 205 Q256 260 96 205 Z" fill="#A3E635" />
      <path d="M150 168 L150 222 M256 182 L256 237 M362 168 L362 222"
        stroke="#14532D" strokeWidth="14" strokeLinecap="round" opacity="0.35" />
      <path d="M216 245 L296 245 L282 400 Q256 414 230 400 Z" fill="#FAF7F0" />
      <path d="M256 245 C256 200 285 175 325 172 C322 212 298 240 256 245 Z" fill="#F59E0B" />
    </svg>
  );
}

// Panel visual bento: di layar lebar panel kiri, di HP header ringkas.
function PanelVisual() {
  return (
    <aside className="auth-visual">
      <div className="auth-merek">
        <MarkT />
        <div>
          <div className="auth-wordmark">Tampah<i>.</i></div>
          <p className="auth-tagline">Harga pagi, kasir rapi</p>
        </div>
      </div>
      <div className="auth-bento">
        <div className="auth-tile auth-tile-lebar">
          <Sunrise size={24} aria-hidden="true" />
          <strong>Harga pagi dari pasar</strong>
          <span>Acuan harga harian, owner yang memutuskan.</span>
        </div>
        <div className="auth-tile">
          <WifiOff size={24} aria-hidden="true" />
          <strong>Offline-first</strong>
          <span>Kasir tetap jalan tanpa sinyal.</span>
        </div>
        <div className="auth-tile">
          <NotebookText size={24} aria-hidden="true" />
          <strong>Kasbon tercatat</strong>
          <span>Piutang pelanggan rapi per orang.</span>
        </div>
      </div>
    </aside>
  );
}

function Kerangka({ children }: { children: ReactNode }) {
  return (
    <section className="auth">
      <div className="auth-kartu">
        <PanelVisual />
        <div className="auth-form">{children}</div>
      </div>
    </section>
  );
}

export default function Auth({ onMasuk }: { onMasuk: (s: Sesi) => void }) {
  const [daftar, setDaftar] = useState<Pengguna[] | null>(null);
  const [galat, setGalat] = useState('');
  const [dipilih, setDipilih] = useState<Pengguna | null>(null);
  const [pin, setPin] = useState('');
  const [salah, setSalah] = useState(0);
  const [terkunciSampai, setTerkunciSampai] = useState(0);
  const [sisaKunci, setSisaKunci] = useState(0);
  useEffect(() => {
    if (!terkunciSampai) return;
    const id = setInterval(() => {
      const sisa = Math.ceil((terkunciSampai - Date.now()) / 1000);
      setSisaKunci(Math.max(0, sisa));
      if (sisa <= 0) { setTerkunciSampai(0); clearInterval(id); }
    }, 500);
    return () => clearInterval(id);
  }, [terkunciSampai]);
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
    if (!dipilih || Date.now() < terkunciSampai) return;
    if (await verifikasiPin(pin, dipilih)) {
      tulisKunci(dipilih.id, { gagal: 0, sampai: 0 });
      onMasuk({ id: dipilih.id, nama: dipilih.nama, peran: dipilih.peran });
    } else {
      const k = bacaKunci(dipilih.id);
      k.gagal += 1;
      if (k.gagal >= 5) {
        const detik = Math.min(900, 30 * 2 ** Math.floor((k.gagal - 5) / 5));
        k.sampai = Date.now() + detik * 1000;
        setTerkunciSampai(k.sampai); setSisaKunci(detik);
      }
      tulisKunci(dipilih.id, k);
      setSalah(k.gagal); setPin('');
    }
  }

  if (daftar === null) return (
    <Kerangka>
      <p className="memuat-teks">Memuat pengguna…</p>
      <Skeleton jumlah={2} />
      {galat && <Banner jenis="error">{galat}
        <button className="chip" onClick={muat}>Coba lagi</button></Banner>}
    </Kerangka>);

  if (daftar.length === 0) return (
    <Kerangka>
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
    </Kerangka>);

  return (
    <Kerangka>
      <h2>Masuk</h2>
      <p>Pilih pengguna, lalu masukkan PIN. Berfungsi penuh offline.</p>
      {daftar.map(p => (
        <button key={p.id}
          className={'baris-pelanggan pengguna-pilih' + (dipilih?.id === p.id ? ' terpilih' : '')}
          aria-pressed={dipilih?.id === p.id}
          onClick={() => { setDipilih(p); setPin(''); const k = bacaKunci(p.id); setSalah(k.gagal); setTerkunciSampai(k.sampai > Date.now() ? k.sampai : 0); }}>
          <span className="avatar-peran">
            {p.peran === 'owner' ? <Crown size={22} /> : <ShoppingBasket size={22} />}
          </span>
          <span><strong>{p.nama}</strong><br /><small>{p.peran}</small></span>
        </button>))}
      {dipilih && <>
        <p className="label label-tengah">PIN {dipilih.nama}</p>
        {terkunciSampai > Date.now()
          ? <Banner jenis="error">Terlalu banyak PIN salah. Coba lagi dalam {sisaKunci} detik.</Banner>
          : salah > 0 && <Banner jenis="error">PIN salah ({salah}×). Coba lagi.</Banner>}
        <Keypad pin={pin} setPin={setPin} onSelesai={masuk} />
      </>}
    </Kerangka>);
}
