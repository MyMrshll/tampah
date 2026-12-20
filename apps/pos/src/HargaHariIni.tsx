import { useEffect, useMemo, useState } from 'react';
import { KATALOG, type Produk } from './katalog';
import { db } from './db';
import { Banner, Skeleton } from './ui';

// Acuan contoh pagi ini (nanti diisi pipeline AI Pasar + pembelian terakhir).
// pasar: null = tidak ada acuan resmi (sayur daun) — ditampilkan apa adanya.
interface Acuan { kemarin: number; beli: number; pasar: number | null; sumber?: string }
const ACUAN: Record<string, Acuan> = {
  'cabai-merah': { kemarin: 70000, beli: 60000, pasar: 75000, sumber: 'Berita lokal Pasar Bina Usaha, 14 Des' },
  'cabai-rawit': { kemarin: 60000, beli: 52000, pasar: 65000, sumber: 'Berita lokal Pasar Bina Usaha, 14 Des' },
  'bawang-merah': { kemarin: 42000, beli: 36000, pasar: 45000, sumber: 'Berita lokal Pasar Bina Usaha, 14 Des' },
  'bawang-putih': { kemarin: 32000, beli: 26000, pasar: 32000, sumber: 'PIHPS Kota Meulaboh' },
  'tomat': { kemarin: 20000, beli: 16000, pasar: 24000, sumber: 'Berita lokal Pasar Bina Usaha, 14 Des' },
  'kangkung': { kemarin: 3000, beli: 2000, pasar: null },
  'bayam': { kemarin: 3000, beli: 2000, pasar: null },
  'sawi': { kemarin: 4000, beli: 2500, pasar: null },
  'kemangi': { kemarin: 2000, beli: 1200, pasar: null },
  'daun-bawang': { kemarin: 3000, beli: 1800, pasar: null },
  'terong': { kemarin: 12000, beli: 8000, pasar: null },
  'timun': { kemarin: 10000, beli: 6500, pasar: null },
  'labu-siam': { kemarin: 4000, beli: 2500, pasar: null },
  'jagung': { kemarin: 5000, beli: 3000, pasar: null },
  'kentang': { kemarin: 15000, beli: 12000, pasar: null },
  'wortel': { kemarin: 14000, beli: 10000, pasar: null },
  'ubi': { kemarin: 9000, beli: 6000, pasar: null },
  'lengkuas': { kemarin: 20000, beli: 14000, pasar: null },
  'jahe': { kemarin: 26000, beli: 20000, pasar: null },
  'kunyit': { kemarin: 18000, beli: 12000, pasar: null },
};
const MARGIN = 0.25;
const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const langkah = (p: Produk) => (p.satuan === 'kg' ? 500 : 100);
const bulat = (n: number, s: number) => Math.round(n / s) * s;

// Saran deterministik & bisa diaudit: max(beli terakhir + margin, 95% acuan pasar),
// perubahan dibatasi ±30% dari harga kemarin.
function saran(p: Produk, a: Acuan) {
  let v = a.beli * (1 + MARGIN);
  if (a.pasar) v = Math.max(v, a.pasar * 0.95);
  v = Math.min(Math.max(v, a.kemarin * 0.7), a.kemarin * 1.3);
  return bulat(v, langkah(p));
}

type Keputusan = { harga: number; dasar: 'saran' | 'kemarin' | 'manual' };

export default function HargaHariIni() {
  const [keputusan, setKeputusan] = useState<Record<string, Keputusan>>({});
  const [manual, setManual] = useState<Record<string, string>>({});
  const [tampilkanTetap, setTampilkanTetap] = useState(false);
  const [diterapkan, setDiterapkan] = useState<string | null>(null);
  const [audit, setAudit] = useState<{ nama: string; lama: number; baru: number; dasar: string; pada: string }[]>([]);

  const [beliNyata, setBeliNyata] = useState<Record<string, number> | null>(null);
  useEffect(() => { db.auditHarga.orderBy('pada').reverse().limit(8).toArray().then(setAudit); }, [diterapkan]);
  useEffect(() => { db.batch.orderBy('masukPada').toArray().then(rows => {
    const m: Record<string, number> = {};
    for (const r of rows) m[r.produkId] = r.hargaBeli;
    setBeliNyata(m);
  }); }, []);

  const baris = useMemo(() => KATALOG.map(p => {
    const a = { ...ACUAN[p.id], beli: beliNyata?.[p.id] ?? ACUAN[p.id].beli }; const s = saran(p, a);
    return { p, a, s, berubah: s !== a.kemarin };
  }).sort((x, y) => Math.abs(y.s - y.a.kemarin) / y.a.kemarin - Math.abs(x.s - x.a.kemarin) / x.a.kemarin), [beliNyata]);
  const berubah = baris.filter(b => b.berubah);
  const tetap = baris.filter(b => !b.berubah);
  const naik = berubah.filter(b => b.s > b.a.kemarin).length;

  function putuskan(id: string, k: Keputusan) { setKeputusan(d => ({ ...d, [id]: k })); }
  function setujuiSemua() {
    setKeputusan(d => {
      const n = { ...d };
      for (const b of berubah) if (!n[b.p.id]) n[b.p.id] = { harga: b.s, dasar: 'saran' };
      return n;
    });
  }
  async function terapkan() {
    const sekarang = new Date().toISOString();
    const entri = Object.entries(keputusan);
    await db.transaction('rw', db.harga, db.auditHarga, db.outbox, async () => {
      for (const [id, k] of entri) {
        const p = KATALOG.find(x => x.id === id)!;
        await db.harga.put({ produkId: id, harga: k.harga, diterapkanPada: sekarang, dasar: k.dasar });
        await db.auditHarga.add({ id: crypto.randomUUID(), produkId: id, nama: p.nama,
          lama: ACUAN[id].kemarin, baru: k.harga, dasar: k.dasar, pada: sekarang });
      }
      await db.outbox.add({ operationId: crypto.randomUUID(), tipe: 'harga_diterapkan',
        payload: { keputusan }, dibuatPada: sekarang, urutanPerangkat: Date.now() });
    });
    setDiterapkan(`${entri.length} harga diterapkan dan langsung berlaku di kasir.`);
    setKeputusan({});
  }
  async function urungkan() {
    // Kembalikan ke harga kemarin untuk semua yang terakhir diterapkan.
    const semua = await db.harga.toArray();
    await db.transaction('rw', db.harga, async () => {
      for (const h of semua) await db.harga.put({ ...h, harga: ACUAN[h.produkId]?.kemarin ?? h.harga,
        diterapkanPada: new Date().toISOString(), dasar: 'undo' });
    });
    setDiterapkan('Harga dikembalikan ke harga kemarin.');
  }


  const tile = ({ p, a, s }: typeof baris[number]) => {
    const k = keputusan[p.id];
    const pct = Math.round(((s - a.kemarin) / a.kemarin) * 100);
    return (
      <article key={p.id} className={'tile tile-lebar' + (k ? ' terpilih' : '')}>
        <div className="tile-kepala">
          <strong>{p.ikon} {p.nama}</strong>
          {pct !== 0 && <span className={'lencana ' + (pct > 0 ? 'lencana-naik' : 'lencana-turun')}>
            {pct > 0 ? '▲' : '▼'} {Math.abs(pct)}%</span>}
        </div>
        <div className="acuan">
          <span>Kemarin<br /><strong>{rp(a.kemarin)}</strong></span>
          <span>Beli{beliNyata?.[p.id] ? ' terakhir' : ' (contoh)'}<br /><strong>{rp(a.beli)}</strong></span>
          <span>Acuan pasar<br /><strong>{a.pasar ? rp(a.pasar) : '—'}</strong></span>
        </div>
        {a.sumber && <small>{a.sumber} <span className="lencana lencana-contoh">contoh</span></small>}
        <div className="saran-baris">
          <span className="label">{k ? (k.dasar === 'saran' ? 'Dipilih: saran' : k.dasar === 'kemarin' ? 'Dipilih: tetap kemarin' : 'Dipilih: manual') : 'Saran hari ini'}</span>
          <strong className="saran-nilai">{rp(k?.harga ?? s)}<small>/{p.satuan}</small></strong>
        </div>
        <div className="kontrol-harga">
          <div className="kontrol-baris">
            <button className={'chip' + (k?.dasar === 'saran' ? ' aktif' : '')}
              aria-pressed={k?.dasar === 'saran'}
              onClick={() => putuskan(p.id, { harga: s, dasar: 'saran' })}>Pakai saran</button>
            <button className={'chip' + (k?.dasar === 'kemarin' ? ' aktif' : '')}
              aria-pressed={k?.dasar === 'kemarin'}
              onClick={() => putuskan(p.id, { harga: a.kemarin, dasar: 'kemarin' })}>Tetap kemarin</button>
          </div>
          <span className="manual">
            <button aria-label={`Turunkan harga ${p.nama}`}
              onClick={() => putuskan(p.id, { harga: Math.max(langkah(p), (k?.harga ?? s) - langkah(p)), dasar: 'manual' })}>−</button>
            <input className="input" type="number" inputMode="numeric" placeholder="Manual"
              aria-label={`Harga manual ${p.nama}`}
              value={manual[p.id] ?? (k?.dasar === 'manual' ? k.harga : '')}
              onChange={e => {
                setManual(m => ({ ...m, [p.id]: e.target.value }));
                const v = Number(e.target.value);
                if (v > 0) putuskan(p.id, { harga: v, dasar: 'manual' });
              }} />
            <button aria-label={`Naikkan harga ${p.nama}`}
              onClick={() => putuskan(p.id, { harga: (k?.harga ?? s) + langkah(p), dasar: 'manual' })}>+</button>
          </span>
        </div>
      </article>);
  };

  if (beliNyata === null) return (
    <section className="harga"><h2>Harga Hari Ini</h2><Skeleton jumlah={4} /></section>);

  return (
    <section className="harga">
      <div className="bento">
        <article className="tile tile-hero">
          <span className="label terang">Harga Hari Ini</span>
          <strong className="nilai-hero">{berubah.length} komoditas perlu keputusan</strong>
          <span>{naik} disarankan naik · {berubah.length - naik} turun · {tetap.length} tetap</span>
          <button className="btn-utama btn-terang"
            onClick={setujuiSemua}>✓ Setujui semua saran sekali ketuk</button>
          <small>Keputusan manual / tetap kemarin tidak ditimpa.</small>
        </article>
        <article className="tile">
          <span className="label">Acuan pasar</span>
          <strong className="nilai">Contoh</strong>
          <small><span className="lencana lencana-contoh">contoh</span> AI Pasar belum tersambung —
            acuan di bawah contoh statis (berita lokal 14 Des), bukan fetch segar.
            Harga beli terakhir memakai pembelian nyata bila sudah dicatat.
            {' '}{baris.filter(b => b.a.pasar).length} komoditas beracuan pasar,{' '}
            {baris.filter(b => !b.a.pasar).length} tanpa acuan resmi (saran dari beli + margin).</small>
        </article>
        <article className="tile">
          <span className="label">Target margin</span>
          <strong className="nilai">{MARGIN * 100}%</strong>
          <small>Saran = max(beli + margin, 95% acuan pasar), maks berubah ±30%</small>
        </article>
      </div>

      {diterapkan && <Banner onTutup={() => setDiterapkan(null)}>{diterapkan}{' '}
        <button className="chip" onClick={urungkan}>Urungkan</button></Banner>}

      <div className="bento">{berubah.map(tile)}</div>

      <button className="btn-ghost lebar" onClick={() => setTampilkanTetap(!tampilkanTetap)}>
        {tampilkanTetap ? 'Sembunyikan' : `Lihat ${tetap.length} komoditas yang tetap`}</button>
      {tampilkanTetap && <div className="bento">{tetap.map(tile)}</div>}

      {audit.length > 0 && <>
        <h3>Riwayat perubahan harga</h3>
        <article className="tile tile-lebar">
          {audit.map((a, i) => (
            <div key={i} className="baris-audit">
              <span><strong>{a.nama}</strong> <small>({a.dasar})</small><br />
                <small>{new Date(a.pada).toLocaleString('id-ID')}</small></span>
              <span>{rp(a.lama)} → <strong>{rp(a.baru)}</strong></span>
            </div>))}
        </article>
      </>}

      {Object.keys(keputusan).length > 0 &&
        <button className="btn-utama bar-terapkan" onClick={terapkan}>
          Terapkan {Object.keys(keputusan).length} harga</button>}
    </section>
  );
}
