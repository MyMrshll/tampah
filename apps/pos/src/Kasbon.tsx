import { useEffect, useState } from 'react';
import { db, piutangPerPelanggan, shiftAktif } from './db';
import { BookOpenCheck, MessageCircle, Phone, Plus } from 'lucide-react';
import { Banner, KepalaSheet } from './ui';

const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
type Baris = Awaited<ReturnType<typeof piutangPerPelanggan>>[number];

export default function Kasbon() {
  const [daftar, setDaftar] = useState<Baris[] | null>(null);
  const [sheetTambah, setSheetTambah] = useState(false);
  const [nama, setNama] = useState('');
  const [telepon, setTelepon] = useState('');
  const [limit, setLimit] = useState('100000');
  const [bayar, setBayar] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState('');

  async function muat() { setDaftar(await piutangPerPelanggan()); }
  useEffect(() => { muat(); }, []);

  async function tambah() {
    if (!nama.trim()) return;
    const p = { id: crypto.randomUUID(), nama: nama.trim(), telepon: telepon || undefined,
      limit: Number(limit) || 0, dibuatPada: new Date().toISOString() };
    await db.transaction('rw', db.pelanggan, db.outbox, async () => {
      await db.pelanggan.add(p);
      await db.outbox.add({ operationId: p.id, tipe: 'pelanggan_baru',
        payload: p as unknown as Record<string, unknown>,
        dibuatPada: p.dibuatPada, urutanPerangkat: Date.now() });
    });
    setNama(''); setTelepon(''); setSheetTambah(false); setPesan(`Pelanggan ${p.nama} ditambahkan, limit ${rp(p.limit)}.`); muat();
  }

  async function lunasi(p: Baris) {
    const jumlah = Number(bayar[p.id]);
    if (!(jumlah > 0) || jumlah > p.piutang) return;
    const shift = await shiftAktif();
    const l = { id: crypto.randomUUID(), pelangganId: p.id, nama: p.nama, jumlah,
      shiftId: shift?.id, pada: new Date().toISOString() };
    await db.transaction('rw', db.pelunasan, db.kasGerak, db.outbox, async () => {
      await db.pelunasan.add(l);
      if (shift) await db.kasGerak.add({ id: crypto.randomUUID(), shiftId: shift.id,
        arah: 'masuk', jumlah, keterangan: `Pelunasan kasbon ${p.nama}`, pada: l.pada });
      await db.outbox.add({ operationId: l.id, tipe: 'pelunasan_kasbon',
        payload: l as unknown as Record<string, unknown>,
        dibuatPada: l.pada, urutanPerangkat: Date.now() });
    });
    setPesan(`Pelunasan ${p.nama} ${rp(jumlah)} tercatat${shift ? ' dan masuk kas shift' : ' (shift tidak aktif, kas tidak berubah)'}. Sisa piutang ${rp(p.piutang - jumlah)}.`);
    setBayar(b => ({ ...b, [p.id]: '' })); muat();
  }

  const terurut = [...(daftar ?? [])].sort((a, b) =>
    Number(b.lewat) - Number(a.lewat) || b.umurHari - a.umurHari || b.piutang - a.piutang);
  const total = terurut.reduce((a, p) => a + p.piutang, 0);
  return (
    <section className="panel">
      <div className="tile-kepala">
        <h2><BookOpenCheck size={22} style={{ verticalAlign: -3 }} /> Kasbon pelanggan</h2>
        <button className="btn-utama" onClick={() => setSheetTambah(true)}>
          <Plus size={18} style={{ verticalAlign: -3 }} /> Pelanggan</button>
      </div>
      <p>Total piutang berjalan: <strong>{rp(total)}</strong>
        {terurut.some(p => p.lewat) && <> · <span style={{ color: 'var(--danger-ink)', fontWeight: 700 }}>
          {terurut.filter(p => p.lewat).length} lewat 7 hari</span></>}</p>
      {pesan && <Banner onTutup={() => setPesan('')}>{pesan}</Banner>}
      {daftar === null && <p className="memuat-teks">Memuat pelanggan…</p>}
      {daftar !== null && daftar.length === 0 && <p>Belum ada pelanggan. Ketuk + Pelanggan,
        lalu mereka bisa dipilih saat pembayaran kasbon di kasir.</p>}
      {terurut.map(p => (
        <article key={p.id} className="tile" style={{ marginBottom: 10,
          outline: p.lewat ? '2px solid var(--danger)' : undefined }}>
          <div className="tile-kepala"><strong>{p.nama}</strong>
            <strong className="angka">{rp(p.piutang)}</strong></div>
          <small>Limit {rp(p.limit)} · sisa limit {rp(Math.max(0, p.limit - p.piutang))}
            {p.piutang > 0 ? ` · kasbon tertua ${p.umurHari} hari${p.lewat ? ' · lewat 7 hari' : ''}` : ' · lunas'}</small>
          {p.telepon && <div>
            <a className="tautan-kontak" href={`tel:${p.telepon}`}>
              <Phone size={16} />&nbsp;{p.telepon}</a>
            <a className="tautan-kontak" target="_blank" rel="noreferrer"
              href={`https://wa.me/${p.telepon.replace(/\D/g, '').replace(/^0/, '62')}`}>
              <MessageCircle size={16} />&nbsp;WhatsApp</a>
          </div>}
          {p.piutang > 0 && <div className="pelunasan">
            <label className="label" htmlFor={`bayar-${p.id}`}>Pelunasan (Rp)</label>
            <input id={`bayar-${p.id}`} className="input" type="number" inputMode="numeric"
              placeholder="Bayar sebagian / penuh" value={bayar[p.id] ?? ''}
              onChange={e => setBayar(b => ({ ...b, [p.id]: e.target.value }))} />
            <div className="pelunasan-aksi">
              <button className="chip" onClick={() => setBayar(b => ({ ...b, [p.id]: String(p.piutang) }))}>
                Penuh {rp(p.piutang)}</button>
              <button className="btn-utama" disabled={!(Number(bayar[p.id]) > 0) || Number(bayar[p.id]) > p.piutang}
                onClick={() => lunasi(p)}>Catat pelunasan</button>
            </div>
          </div>}
        </article>))}
      {sheetTambah && (
        <div className="sheet-latar" onClick={() => setSheetTambah(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Tambah pelanggan"
            onClick={e => e.stopPropagation()}>
            <KepalaSheet judul="Tambah pelanggan" onTutup={() => setSheetTambah(false)} />
            <label className="label" htmlFor="pelanggan-nama">Nama pelanggan</label>
            <input id="pelanggan-nama" className="input" placeholder="mis. Bu Aminah" value={nama}
              onChange={e => setNama(e.target.value)} autoFocus />
            <label className="label" htmlFor="pelanggan-telepon">Telepon (opsional)</label>
            <input id="pelanggan-telepon" className="input" type="tel" inputMode="tel"
              placeholder="08…" value={telepon} onChange={e => setTelepon(e.target.value)} />
            <label className="label" htmlFor="pelanggan-limit">Limit kasbon (Rp)</label>
            <input id="pelanggan-limit" className="input" type="number" inputMode="numeric" value={limit}
              onChange={e => setLimit(e.target.value)} />
            <button className="btn-utama lebar" disabled={!nama.trim()} onClick={tambah}>
              Tambah pelanggan</button>
            <button className="btn-ghost lebar" onClick={() => setSheetTambah(false)}>Batal</button>
          </div>
        </div>)}
    </section>
  );
}
