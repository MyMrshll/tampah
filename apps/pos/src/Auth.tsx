import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Crown, Eye, EyeOff, NotebookText, ShoppingBasket, Sunrise, WifiOff } from 'lucide-react';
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

function KolomPassword({ id, label, nilai, setNilai, autoComplete, onEnter }: {
  id: string; label: string; nilai: string; setNilai: (v: string) => void;
  autoComplete: string; onEnter?: () => void;
}) {
  const [lihat, setLihat] = useState(false);
  return (
    <>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="kolom-password">
        <input id={id} className="input" type={lihat ? 'text' : 'password'} value={nilai}
          autoComplete={autoComplete} onChange={e => setNilai(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && onEnter) onEnter(); }} />
        <button type="button" className="tombol-lihat" aria-label={lihat ? 'Sembunyikan password' : 'Lihat password'}
          aria-pressed={lihat} onClick={() => setLihat(!lihat)}>
          {lihat ? <EyeOff size={22} /> : <Eye size={22} />}
        </button>
      </div>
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
  const [password, setPassword] = useState('');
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
  const [passwordOwner, setPasswordOwner] = useState('');
  const [passwordOwnerUlang, setPasswordOwnerUlang] = useState('');
  const [denganKasir, setDenganKasir] = useState(false);
  const [namaKasir, setNamaKasir] = useState('');
  const [passwordKasir, setPasswordKasir] = useState('');
  const [passwordKasirUlang, setPasswordKasirUlang] = useState('');
  const [gantiUntuk, setGantiUntuk] = useState<Pengguna | null>(null);
  const [passwordBaru, setPasswordBaru] = useState('');
  const [passwordBaruUlang, setPasswordBaruUlang] = useState('');

  function muat() {
    setGalat('');
    db.pengguna.toArray().then(setDaftar)
      .catch(() => setGalat('Data pengguna gagal dimuat dari perangkat.'));
  }
  useEffect(muat, []);

  async function setup() {
    if (!namaOwner.trim() || passwordOwner.length < 6 || passwordOwner !== passwordOwnerUlang) return;
    const owner = await buatPengguna(namaOwner.trim(), 'owner', passwordOwner);
    if (denganKasir && namaKasir.trim() && passwordKasir.length >= 6 && passwordKasir === passwordKasirUlang)
      await buatPengguna(namaKasir.trim(), 'kasir', passwordKasir);
    onMasuk({ id: owner.id, nama: owner.nama, peran: 'owner' });
  }
  async function masuk() {
    if (!dipilih || Date.now() < terkunciSampai) return;
    if (await verifikasiPin(password, dipilih)) {
      tulisKunci(dipilih.id, { gagal: 0, sampai: 0 });
      // PIN lama (angka pendek) tetap bisa masuk; tawarkan ganti password.
      if (/^\d{4,8}$/.test(password)) { setGantiUntuk(dipilih); setPassword(''); return; }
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
      setSalah(k.gagal); setPassword('');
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
      <p>Buat akun owner dulu. Password dipakai masuk offline di perangkat ini —
        kasir tidak bisa membuka Harga Hari Ini dan laporan owner.</p>
      <label className="label" htmlFor="nama-owner">Nama owner</label>
      <input id="nama-owner" className="input" value={namaOwner}
        onChange={e => setNamaOwner(e.target.value)} autoComplete="name" />
      <KolomPassword id="password-owner" label="Password owner (min. 6 karakter)"
        nilai={passwordOwner} setNilai={setPasswordOwner} autoComplete="new-password" />
      <KolomPassword id="password-owner-ulang" label="Ulangi password owner"
        nilai={passwordOwnerUlang} setNilai={setPasswordOwnerUlang} autoComplete="new-password" />
      {passwordOwner && passwordOwner.length < 6 &&
        <Banner jenis="error">Password owner minimal 6 karakter.</Banner>}
      {passwordOwnerUlang && passwordOwner !== passwordOwnerUlang &&
        <Banner jenis="error">Password tidak sama. Periksa lagi.</Banner>}
      {!denganKasir
        ? <button className="btn-ghost lebar" onClick={() => setDenganKasir(true)}>
            + Tambah kasir sekarang (opsional)</button>
        : <>
            <h3>Kasir</h3>
            <label className="label" htmlFor="nama-kasir">Nama kasir</label>
            <input id="nama-kasir" className="input" value={namaKasir}
              onChange={e => setNamaKasir(e.target.value)} />
            <KolomPassword id="password-kasir" label="Password kasir (min. 6 karakter)"
              nilai={passwordKasir} setNilai={setPasswordKasir} autoComplete="new-password" />
            <KolomPassword id="password-kasir-ulang" label="Ulangi password kasir"
              nilai={passwordKasirUlang} setNilai={setPasswordKasirUlang} autoComplete="new-password" />
            {passwordKasir && passwordKasir.length < 6 &&
              <Banner jenis="error">Password kasir minimal 6 karakter.</Banner>}
            {passwordKasirUlang && passwordKasir !== passwordKasirUlang &&
              <Banner jenis="error">Password kasir tidak sama. Periksa lagi.</Banner>}
            <button className="btn-ghost lebar" onClick={() => setDenganKasir(false)}>
              Lewati kasir, tambah nanti</button>
          </>}
      <button className="btn-utama lebar"
        disabled={!namaOwner.trim() || passwordOwner.length < 6 || passwordOwner !== passwordOwnerUlang || (denganKasir && !!namaKasir.trim() && (passwordKasir.length < 6 || passwordKasir !== passwordKasirUlang))}
        onClick={setup}>Buat akun &amp; masuk</button>
    </Kerangka>);

  if (gantiUntuk) return (
    <Kerangka>
      <h2>Ganti PIN jadi password?</h2>
      <p>Kamu masuk dengan PIN lama. Sekarang login memakai password per pengguna —
        buat password baru minimal 6 karakter agar lebih aman, atau lewati dan tetap
        pakai PIN lama sebagai password.</p>
      <KolomPassword id="password-baru" label="Password baru (min. 6 karakter)"
        nilai={passwordBaru} setNilai={setPasswordBaru} autoComplete="new-password" />
      <KolomPassword id="password-baru-ulang" label="Ulangi password baru"
        nilai={passwordBaruUlang} setNilai={setPasswordBaruUlang} autoComplete="new-password" />
      {passwordBaru && passwordBaru.length < 6 &&
        <Banner jenis="error">Password minimal 6 karakter.</Banner>}
      {passwordBaruUlang && passwordBaru !== passwordBaruUlang &&
        <Banner jenis="error">Password tidak sama. Periksa lagi.</Banner>}
      <button className="btn-utama lebar"
        disabled={passwordBaru.length < 6 || passwordBaru !== passwordBaruUlang}
        onClick={async () => {
          await db.pengguna.update(gantiUntuk.id, { hashPin: await hashPinBaru(passwordBaru) });
          onMasuk({ id: gantiUntuk.id, nama: gantiUntuk.nama, peran: gantiUntuk.peran });
        }}>Simpan password &amp; masuk</button>
      <button className="btn-ghost lebar"
        onClick={() => onMasuk({ id: gantiUntuk.id, nama: gantiUntuk.nama, peran: gantiUntuk.peran })}>
        Lewati, tetap pakai PIN lama</button>
    </Kerangka>);

  return (
    <Kerangka>
      <h2>Masuk</h2>
      <p>Pilih pengguna, lalu masukkan password. Berfungsi penuh offline.</p>
      {daftar.map(p => (
        <button key={p.id}
          className={'baris-pelanggan pengguna-pilih' + (dipilih?.id === p.id ? ' terpilih' : '')}
          aria-pressed={dipilih?.id === p.id}
          onClick={() => { setDipilih(p); setPassword(''); const k = bacaKunci(p.id); setSalah(k.gagal); setTerkunciSampai(k.sampai > Date.now() ? k.sampai : 0); }}>
          <span className="avatar-peran">
            {p.peran === 'owner' ? <Crown size={22} /> : <ShoppingBasket size={22} />}
          </span>
          <span><strong>{p.nama}</strong><br /><small>{p.peran}</small></span>
        </button>))}
      {dipilih && <>
        {terkunciSampai > Date.now()
          ? <Banner jenis="error">Terlalu banyak password salah. Coba lagi dalam {sisaKunci} detik.</Banner>
          : salah > 0 && <Banner jenis="error">Password salah ({salah}×). Coba lagi.</Banner>}
        <KolomPassword id="password-masuk" label={`Password ${dipilih.nama}`}
          nilai={password} setNilai={setPassword} autoComplete="current-password" onEnter={masuk} />
        <button className="btn-utama lebar" disabled={!password || terkunciSampai > Date.now()}
          onClick={masuk}>Masuk</button>
      </>}
    </Kerangka>);
}
