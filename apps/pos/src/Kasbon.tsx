import { useEffect, useState } from 'react';
import { db, piutangPerPelanggan, shiftAktif } from './db';

const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
type Baris = Awaited<ReturnType<typeof piutangPerPelanggan>>[number];

export default function Kasbon() {
  const [daftar, setDaftar] = useState<Baris[]>([]);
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
    setNama(''); setTelepon(''); setPesan(`Pelanggan ${p.nama} ditambahkan, limit ${rp(p.limit)}.`); muat();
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

  const total = daftar.reduce((a, p) => a + p.piutang, 0);
  return (
    <section className="panel">
      <h2>📒 Kasbon pelanggan</h2>
      <p className="angka">Total piutang berjalan: <strong>{rp(total)}</strong>
        {daftar.some(p => p.lewat) && <> · <span style={{ color: 'var(--danger)' }}>
          {daftar.filter(p => p.lewat).length} lewat 7 hari</span></>}</p>
      {pesan && <div className="banner-sukses">{pesan}</div>}
      {daftar.length === 0 && <p>Belum ada pelanggan. Tambahkan pelanggan tetap di bawah,
        lalu mereka bisa dipilih saat pembayaran kasbon di kasir.</p>}
      {daftar.map(p => (
        <article key={p.id} className="tile" style={{ marginBottom: 10,
          outline: p.lewat ? '2px solid var(--danger)' : undefined }}>
          <div className="tile-kepala"><strong>{p.nama}</strong>
            <strong className="angka">{rp(p.piutang)}</strong></div>
          <small className="angka">Limit {rp(p.limit)} · sisa limit {rp(Math.max(0, p.limit - p.piutang))}
            {p.telepon ? ` · ${p.telepon}` : ''}
            {p.piutang > 0 ? ` · kasbon tertua ${p.umurHari} hari${p.lewat ? ' ⚠️ lewat 7 hari' : ''}` : ' · lunas'}</small>
          {p.piutang > 0 && <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <input className="input angka" type="number" inputMode="numeric"
              placeholder="Bayar sebagian / penuh (Rp)" value={bayar[p.id] ?? ''}
              onChange={e => setBayar(b => ({ ...b, [p.id]: e.target.value }))} />
            <button className="chip" onClick={() => setBayar(b => ({ ...b, [p.id]: String(p.piutang) }))}>Penuh</button>
            <button className="btn-tunai" disabled={!(Number(bayar[p.id]) > 0) || Number(bayar[p.id]) > p.piutang}
              onClick={() => lunasi(p)}>Catat</button>
          </div>}
        </article>))}
      <h3>Tambah pelanggan</h3>
      <input className="input" placeholder="Nama pelanggan" value={nama}
        onChange={e => setNama(e.target.value)} />
      <input className="input" placeholder="Telepon (opsional)" value={telepon}
        onChange={e => setTelepon(e.target.value)} style={{ marginTop: 8 }} />
      <label className="label">Limit kasbon (Rp)</label>
      <input className="input angka" type="number" inputMode="numeric" value={limit}
        onChange={e => setLimit(e.target.value)} />
      <button className="btn-kasbon lebar" disabled={!nama.trim()} onClick={tambah}>Tambah pelanggan</button>
    </section>
  );
}
