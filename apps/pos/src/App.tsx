import { useEffect, useState } from 'react';
import { db } from './db';
import Kasir from './Kasir';
import HargaHariIni from './HargaHariIni';
import Stok from './Stok';
import Shift from './Shift';
import Beranda from './Beranda';
import Kasbon from './Kasbon';
import { mulaiSinkronOtomatis } from './sinkron';
import Auth, { type Sesi } from './Auth';

// Kerangka awal: beranda pemilik bento (phone-first).
// Layar kasir, Harga Hari Ini, dan modul lain menyusul sesuai PRD Bab 10.
export default function App() {
  const [antrean, setAntrean] = useState(0);
  const [tab, setTab] = useState<'kasir' | 'harga' | 'stok' | 'shift' | 'kasbon' | 'beranda'>('kasir');
  const [online, setOnline] = useState(navigator.onLine);
  const [sesi, setSesi] = useState<Sesi | null>(() => {
    try { return JSON.parse(sessionStorage.getItem('tampah-sesi') ?? 'null'); }
    catch { return null; }
  });
  function masuk(s: Sesi) { sessionStorage.setItem('tampah-sesi', JSON.stringify(s)); setSesi(s); }
  function kunci() { sessionStorage.removeItem('tampah-sesi'); setSesi(null); setTab('kasir'); }

  useEffect(() => {
    const hitung = () => db.outbox.count().then(setAntrean);
    hitung();
    const berhentiSinkron = mulaiSinkronOtomatis(setAntrean);
    const id = setInterval(hitung, 5000);
    const ubah = () => setOnline(navigator.onLine);
    window.addEventListener('online', ubah);
    window.addEventListener('offline', ubah);
    return () => { berhentiSinkron(); clearInterval(id); window.removeEventListener('online', ubah);
      window.removeEventListener('offline', ubah); };
  }, []);

  if (!sesi) return <main><Auth onMasuk={masuk} /></main>;
  const owner = sesi.peran === 'owner';
  return (
    <main>
      <header style={{ padding: '16px 16px 0', display: 'flex', justifyContent: 'space-between' }}>
        <strong style={{ fontSize: 22 }}>Tampah<span style={{ color: '#15803D' }}>.</span></strong>
        <span className="angka">{online ? '● Online' : '● Offline'} · antrean {antrean}
          {' '}· {sesi.nama} ({sesi.peran}){' '}
          <button className="chip" onClick={kunci}>🔒 Kunci</button></span>
      </header>
      <nav className="tab-baris">
        <button className={'chip' + (tab === 'kasir' ? ' aktif' : '')} onClick={() => setTab('kasir')}>🧺 Kasir</button>
        {owner && <button className={'chip' + (tab === 'harga' ? ' aktif' : '')} onClick={() => setTab('harga')}>🌅 Harga</button>}
        <button className={'chip' + (tab === 'stok' ? ' aktif' : '')} onClick={() => setTab('stok')}>📦 Stok</button>
        <button className={'chip' + (tab === 'shift' ? ' aktif' : '')} onClick={() => setTab('shift')}>🕐 Shift</button>
        <button className={'chip' + (tab === 'kasbon' ? ' aktif' : '')} onClick={() => setTab('kasbon')}>📒 Kasbon</button>
        {owner && <button className={'chip' + (tab === 'beranda' ? ' aktif' : '')} onClick={() => setTab('beranda')}>🏠 Beranda</button>}
      </nav>
      {tab === 'kasir' ? <Kasir /> : tab === 'harga' && owner ? <HargaHariIni /> : tab === 'stok' ? <Stok /> : tab === 'shift' ? <Shift /> : tab === 'kasbon' ? <Kasbon /> : owner ? <Beranda /> : <Kasir />}
    </main>
  );
}
