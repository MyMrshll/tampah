import { useEffect, useState } from 'react';
import { db, piutangPerPelanggan, shiftAktif } from './db';
import { AlarmClock, MessageCircle, NotebookText, Phone, Plus, TriangleAlert, Users } from 'lucide-react';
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
  const berutang = terurut.filter(p => p.piutang > 0);
  const lewat = terurut.filter(p => p.lewat);
  const totalLewat = lewat.reduce((a, p) => a + p.piutang, 0);
  return (
    <section className="panel kasbon">
      <div className="tile-kepala">
        <div className="kasbon-judul">
          <h2>Kasbon pelanggan</h2>
          <p className="kasbon-sub">Piutang, limit, dan pelunasan pelanggan kedai.</p>
        </div>
        <button className="btn-utama" onClick={() => setSheetTambah(true)}>
          <Plus size={18} className="ikon-teks" /> Pelanggan</button>
      </div>
      {pesan && <Banner onTutup={() => setPesan('')}>{pesan}</Banner>}
      <div className="bento kasbon-ringkas">
        <div className="tile tile-hero tile-hero-kasbon">
          <span className="label">Total piutang berjalan</span>
          <span className="nilai-hero angka">{daftar === null ? '…' : rp(total)}</span>
          <small>{daftar === null ? 'Memuat pelanggan…'
            : berutang.length > 0
              ? `Dari ${berutang.length} pelanggan yang masih berutang`
              : 'Tidak ada piutang berjalan saat ini'}</small>
        </div>
        <div className="tile">
          <span className="label"><Users size={14} className="ikon-teks" /> Pelanggan berutang</span>
          <span className="nilai angka">{daftar === null ? '…' : berutang.length}</span>
          <small>{daftar === null ? 'Memuat…'
            : `dari ${terurut.length} pelanggan terdaftar`}</small>
        </div>
        <div className={'tile' + (lewat.length > 0 ? ' tile-lewat' : '')}>
          <span className="label"><AlarmClock size={14} className="ikon-teks" /> Lewat 7 hari</span>
          <span className="nilai angka">{daftar === null ? '…' : lewat.length}</span>
          <small>{daftar === null ? 'Memuat…'
            : lewat.length > 0
              ? `${rp(totalLewat)} perlu ditagih lebih dulu`
              : 'Tidak ada yang lewat 7 hari'}</small>
        </div>
      </div>
      {daftar === null && <div className="grid-kasbon" aria-hidden="true">
        <div className="skeleton" /><div className="skeleton" /></div>}
      {daftar !== null && daftar.length === 0 && (
        <div className="kasbon-kosong">
          <span className="kasbon-kosong-ikon" aria-hidden="true"><NotebookText size={40} /></span>
          <div>
            <strong>Belum ada pelanggan kasbon</strong>
            <p>Tambahkan pelanggan, lalu mereka bisa dipilih saat pembayaran kasbon di kasir.</p>
            <button className="btn-utama" onClick={() => setSheetTambah(true)}>
              <Plus size={18} className="ikon-teks" /> Tambah pelanggan</button>
          </div>
        </div>)}
      <div className="grid-kasbon">
      {terurut.map(p => {
        const sisaLimit = Math.max(0, p.limit - p.piutang);
        const persenLimit = p.limit > 0 ? Math.min(100, Math.round(p.piutang / p.limit * 100)) : 0;
        return (
        <article key={p.id} className={'tile tile-kasbon' + (p.lewat ? ' lewat' : '')}>
          <div className="tile-kepala">
            <div className="kasbon-nama">
              <span className="avatar-kasbon" aria-hidden="true">{p.nama.trim().charAt(0).toUpperCase()}</span>
              <div>
                <strong>{p.nama}</strong>
                <small className="kasbon-umur">
                  {p.piutang > 0 ? `Kasbon tertua ${p.umurHari} hari` : 'Lunas, tidak ada piutang'}
                </small>
              </div>
            </div>
            {p.lewat && <span className="lencana lencana-lewat">
              <TriangleAlert size={13} className="ikon-teks" /> Lewat 7 hari</span>}
          </div>
          <div className="kasbon-piutang">
            <span className="label">Piutang</span>
            <span className="nilai angka">{rp(p.piutang)}</span>
          </div>
          <div className="kasbon-limit">
            <div className="kasbon-limit-baris">
              <small>Limit {rp(p.limit)}</small>
              <small>Sisa limit <strong>{rp(sisaLimit)}</strong></small>
            </div>
            <div className="bar-limit" role="img"
              aria-label={`Terpakai ${persenLimit}% dari limit ${rp(p.limit)}`}>
              <i className={persenLimit >= 100 ? 'penuh' : ''} style={{ width: persenLimit + '%' }} />
            </div>
          </div>
          {p.telepon && <div className="kasbon-kontak">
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
              <button className="btn-kasbon" disabled={!(Number(bayar[p.id]) > 0) || Number(bayar[p.id]) > p.piutang}
                onClick={() => lunasi(p)}>Catat pelunasan</button>
            </div>
          </div>}
        </article>); })}
      </div>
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
