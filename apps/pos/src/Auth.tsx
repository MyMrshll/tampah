import { useEffect, useState } from 'react';
import { db, type Pengguna } from './db';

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

export default function Auth({ onMasuk }: { onMasuk: (s: Sesi) => void }) {
  const [daftar, setDaftar] = useState<Pengguna[]>([]);
  const [dipilih, setDipilih] = useState<Pengguna | null>(null);
  const [pin, setPin] = useState('');
  const [salah, setSalah] = useState(0);
  const [namaOwner, setNamaOwner] = useState('');
  const [pinOwner, setPinOwner] = useState('');
  const [namaKasir, setNamaKasir] = useState('');
  const [pinKasir, setPinKasir] = useState('');

  useEffect(() => { db.pengguna.toArray().then(setDaftar); }, []);

  async function setup() {
    if (!namaOwner.trim() || pinOwner.length < 4) return;
    const owner = await buatPengguna(namaOwner.trim(), 'owner', pinOwner);
    if (namaKasir.trim() && pinKasir.length >= 4)
      await buatPengguna(namaKasir.trim(), 'kasir', pinKasir);
    onMasuk({ id: owner.id, nama: owner.nama, peran: 'owner' });
  }
  async function masuk() {
    if (!dipilih) return;
    if (await hashPin(pin, dipilih.garam) === dipilih.hashPin)
      onMasuk({ id: dipilih.id, nama: dipilih.nama, peran: dipilih.peran });
    else { setSalah(s => s + 1); setPin(''); }
  }

  if (daftar.length === 0) return (
    <section className="panel">
      <h2>🧺 Selamat datang di Tampah</h2>
      <p>Buat akun owner dulu. PIN dipakai masuk offline di perangkat ini —
        kasir tidak bisa membuka Harga Hari Ini dan laporan owner.</p>
      <label className="label">Nama owner</label>
      <input className="input" value={namaOwner} onChange={e => setNamaOwner(e.target.value)} />
      <label className="label">PIN owner (min. 4 angka)</label>
      <input className="input angka" type="password" inputMode="numeric" value={pinOwner}
        onChange={e => setPinOwner(e.target.value.replace(/\D/g, ''))} />
      <h3>Kasir (opsional, bisa ditambah nanti)</h3>
      <label className="label">Nama kasir</label>
      <input className="input" value={namaKasir} onChange={e => setNamaKasir(e.target.value)} />
      <label className="label">PIN kasir</label>
      <input className="input angka" type="password" inputMode="numeric" value={pinKasir}
        onChange={e => setPinKasir(e.target.value.replace(/\D/g, ''))} />
      <button className="btn-tunai lebar" disabled={!namaOwner.trim() || pinOwner.length < 4}
        onClick={setup}>Buat akun & masuk</button>
    </section>);

  return (
    <section className="panel">
      <h2>🔐 Masuk Tampah</h2>
      <p>Pilih pengguna, lalu masukkan PIN. Berfungsi penuh offline.</p>
      {daftar.map(p => (
        <button key={p.id} className="baris-pelanggan"
          style={{ outline: dipilih?.id === p.id ? '3px solid var(--primary)' : 'none' }}
          onClick={() => { setDipilih(p); setPin(''); setSalah(0); }}>
          <strong>{p.peran === 'owner' ? '👑' : '🧺'} {p.nama}</strong> · {p.peran}
        </button>))}
      {dipilih && <>
        <label className="label">PIN {dipilih.nama}</label>
        <input className="input angka" type="password" inputMode="numeric" autoFocus
          value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
          onKeyDown={e => e.key === 'Enter' && masuk()} />
        {salah > 0 && <p style={{ color: 'var(--danger)' }}>PIN salah ({salah}×). Coba lagi.</p>}
        <button className="btn-tunai lebar" disabled={pin.length < 4} onClick={masuk}>Masuk</button>
      </>}
    </section>);
}
