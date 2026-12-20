import { useEffect, useState } from 'react';
import { BookOpenCheck, Clock3, FileSpreadsheet, Home, Lock, Package, ShoppingBasket, Sunrise } from 'lucide-react';
import { db } from './db';
import Kasir from './Kasir';
import HargaHariIni from './HargaHariIni';
import Stok from './Stok';
import Shift from './Shift';
import Beranda from './Beranda';
import Kasbon from './Kasbon';
import Rekap from './Rekap';
import { mulaiSinkronOtomatis } from './sinkron';
import Auth, { type Sesi } from './Auth';
import { PENANDA_UI } from './ui';

export type Tab = 'kasir' | 'harga' | 'stok' | 'shift' | 'kasbon' | 'beranda' | 'rekap';

// Kerangka: header ramping sticky, bottom navigation di HP, rail kiri ≥900px.
export default function App() {
  const [antrean, setAntrean] = useState(0);
  const [terakhir, setTerakhir] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('kasir');
  const [online, setOnline] = useState(navigator.onLine);
  const [sesi, setSesi] = useState<Sesi | null>(() => {
    try { return JSON.parse(sessionStorage.getItem('tampah-sesi') ?? 'null'); }
    catch { return null; }
  });
  function masuk(s: Sesi) { sessionStorage.setItem('tampah-sesi', JSON.stringify(s)); setSesi(s); }
  function kunci() { sessionStorage.removeItem('tampah-sesi'); setSesi(null); setTab('kasir'); }

  useEffect(() => {
    const hitung = () => {
      db.outbox.count().then(setAntrean).catch(() => undefined);
      setTerakhir(localStorage.getItem('tampah-sinkron-terakhir'));
    };
    hitung();
    const berhentiSinkron = mulaiSinkronOtomatis(() => hitung());
    const id = setInterval(hitung, 5000);
    const ubah = () => setOnline(navigator.onLine);
    window.addEventListener('online', ubah);
    window.addEventListener('offline', ubah);
    return () => { berhentiSinkron(); clearInterval(id); window.removeEventListener('online', ubah);
      window.removeEventListener('offline', ubah); };
  }, []);

  if (!sesi) return <main><Auth onMasuk={masuk} /></main>;
  const owner = sesi.peran === 'owner';
  const menu: { id: Tab; label: string; Ikon: typeof Home }[] = [
    { id: 'kasir', label: 'Kasir', Ikon: ShoppingBasket },
    ...(owner ? [{ id: 'harga' as Tab, label: 'Harga', Ikon: Sunrise }] : []),
    { id: 'stok', label: 'Stok', Ikon: Package },
    { id: 'shift', label: 'Shift', Ikon: Clock3 },
    { id: 'kasbon', label: 'Kasbon', Ikon: BookOpenCheck },
    ...(owner ? [{ id: 'beranda' as Tab, label: 'Beranda', Ikon: Home },
      { id: 'rekap' as Tab, label: 'Rekap', Ikon: FileSpreadsheet }] : []),
  ];
  const jamTerakhir = terakhir
    ? new Date(terakhir).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <main className="kerangka" data-ui={PENANDA_UI}>
      <header className="kepala">
        <span className="logo"><img src="/icon.svg" alt="" className="logo-mark" />Tampah<i>.</i></span>
        <div className="status-sinkron">
          <span className={'titik ' + (online ? 'online' : 'offline')} aria-hidden="true" />
          <span>
            {online ? 'Online' : 'Offline'} · antrean {antrean}
            {jamTerakhir ? ` · terkirim ${jamTerakhir}` : ''}
            <br />{sesi.nama} ({sesi.peran})
          </span>
          <button className="btn-kunci" onClick={kunci} aria-label="Kunci aplikasi">
            <Lock size={16} /> Kunci
          </button>
        </div>
      </header>
      <nav className="nav-bawah" aria-label="Navigasi utama">
        <img src="/icon.svg" alt="Tampah" className="nav-mark" />
        {menu.map(({ id, label, Ikon }) => (
          <button key={id} className={tab === id ? 'aktif' : ''} title={label} aria-label={label}
            aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Ikon size={22} /><span className="nav-label">{label}</span>
          </button>
        ))}
        <button className="nav-kunci" onClick={kunci} title="Kunci aplikasi" aria-label="Kunci aplikasi">
          <Lock size={22} />
        </button>
      </nav>
      <div className="isi">
        {tab === 'kasir' ? <Kasir onKeTab={setTab} />
          : tab === 'harga' && owner ? <HargaHariIni />
          : tab === 'stok' ? <Stok />
          : tab === 'shift' ? <Shift />
          : tab === 'kasbon' ? <Kasbon />
          : tab === 'rekap' && owner ? <Rekap />
          : owner ? <Beranda onKeTab={setTab} /> : <Kasir onKeTab={setTab} />}
      </div>
    </main>
  );
}
