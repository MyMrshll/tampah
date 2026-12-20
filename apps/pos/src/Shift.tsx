import { useEffect, useState } from 'react';
import { db, shiftAktif, type KasGerak, type Shift as ShiftT, type Transaksi } from './db';

const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');

export default function Shift() {
  const [shift, setShift] = useState<ShiftT | undefined>();
  const [trx, setTrx] = useState<Transaksi[]>([]);
  const [gerak, setGerak] = useState<KasGerak[]>([]);
  const [kasir, setKasir] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('tampah-sesi') ?? '{}').nama ?? ''; }
    catch { return ''; }
  });
  const [modal, setModal] = useState('100000');
  const [jumlah, setJumlah] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [dihitung, setDihitung] = useState('');
  const [pesan, setPesan] = useState('');
  const [riwayat, setRiwayat] = useState<ShiftT[]>([]);

  async function muat() {
    const s = await shiftAktif(); setShift(s);
    if (s) {
      setTrx(await db.transaksi.where('shiftId').equals(s.id).toArray());
      setGerak(await db.kasGerak.where('shiftId').equals(s.id).toArray());
    }
    setRiwayat((await db.shift.orderBy('dibukaPada').reverse().toArray())
      .filter(x => x.ditutupPada).slice(0, 5));
  }
  useEffect(() => { muat(); }, []);

  const tunai = trx.filter(t => t.cara === 'tunai').reduce((a, t) => a + t.total, 0);
  const kasbon = trx.filter(t => t.cara === 'kasbon').reduce((a, t) => a + t.total, 0);
  const masuk = gerak.filter(g => g.arah === 'masuk').reduce((a, g) => a + g.jumlah, 0);
  const keluar = gerak.filter(g => g.arah === 'keluar').reduce((a, g) => a + g.jumlah, 0);
  const kasSeharusnya = (shift?.modalAwal ?? 0) + tunai + masuk - keluar;

  async function buka() {
    if (!kasir.trim()) return;
    const s: ShiftT = { id: crypto.randomUUID(), kasir: kasir.trim(),
      modalAwal: Number(modal) || 0, dibukaPada: new Date().toISOString() };
    await db.shift.add(s); setPesan(`Shift ${s.kasir} dibuka dengan modal ${rp(s.modalAwal)}.`); muat();
  }
  async function catatGerak(arah: 'masuk' | 'keluar') {
    if (!shift || !(Number(jumlah) > 0)) return;
    await db.kasGerak.add({ id: crypto.randomUUID(), shiftId: shift.id, arah,
      jumlah: Number(jumlah), keterangan: keterangan || arah, pada: new Date().toISOString() });
    setJumlah(''); setKeterangan(''); muat();
  }
  async function tutup() {
    if (!shift) return;
    const hitung = Number(dihitung);
    const selisih = hitung - kasSeharusnya;
    const rekap = [
      `🧺 Rekap shift Kedai Sayur Meulaboh`,
      `Kasir: ${shift.kasir} · ${new Date(shift.dibukaPada).toLocaleString('id-ID')} – ${new Date().toLocaleTimeString('id-ID')}`,
      `Transaksi: ${trx.length} (${trx.filter(t => t.cara === 'tunai').length} tunai, ${trx.filter(t => t.cara === 'kasbon').length} kasbon)`,
      `Omzet: ${rp(tunai + kasbon)} · tunai masuk ${rp(tunai)} · kasbon baru ${rp(kasbon)}`,
      `Modal awal ${rp(shift.modalAwal)} + tunai ${rp(tunai)} + masuk ${rp(masuk)} − keluar ${rp(keluar)} = seharusnya ${rp(kasSeharusnya)}`,
      `Kas dihitung: ${rp(hitung)} · selisih: ${rp(selisih)}${selisih === 0 ? ' ✅ pas' : ' ⚠️ periksa'}`,
      `— Tampah · Harga pagi, kasir rapi`,
    ].join('\n');
    const tutupShift: ShiftT = { ...shift, ditutupPada: new Date().toISOString(),
      kasDihitung: hitung, selisih, rekapWa: rekap, statusWa: 'menunggu' };
    await db.transaction('rw', db.shift, db.outbox, async () => {
      await db.shift.put(tutupShift);
      await db.outbox.add({ operationId: `wa-rekap-${shift.id}`, tipe: 'rekap_wa_owner',
        payload: { shiftId: shift.id, teks: rekap },
        dibuatPada: tutupShift.ditutupPada!, urutanPerangkat: Date.now() });
    });
    setPesan('Shift ditutup. Rekap masuk antrean WhatsApp owner (terkirim sekali saat online).');
    setDihitung(''); muat();
  }

  if (!shift) return (
    <section className="panel">
      <h2>🕐 Buka shift</h2>
      {pesan && <div className="banner-sukses">{pesan}</div>}
      <label className="label">Nama kasir</label>
      <input className="input" value={kasir} onChange={e => setKasir(e.target.value)} placeholder="mis. Sari" />
      <label className="label">Modal awal / uang kembalian (Rp)</label>
      <input className="input angka" type="number" inputMode="numeric" value={modal}
        onChange={e => setModal(e.target.value)} />
      <button className="btn-tunai lebar" disabled={!kasir.trim()} onClick={buka}>Buka shift</button>
      {riwayat.map(s => <article key={s.id} className="tile" style={{ marginTop: 12 }}>
        <strong>{s.kasir}</strong> · {new Date(s.dibukaPada).toLocaleDateString('id-ID')}
        <p className="angka"><small>Selisih {rp(s.selisih ?? 0)} · WA owner: {s.statusWa}</small></p>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>{s.rekapWa}</pre>
      </article>)}
    </section>);

  return (
    <section className="panel">
      <h2>🕐 Shift {shift.kasir}</h2>
      <p className="label">Dibuka {new Date(shift.dibukaPada).toLocaleString('id-ID')}</p>
      <div className="bento">
        <article className="tile"><span className="label">Tunai masuk</span>
          <strong className="angka" style={{ fontSize: 22 }}>{rp(tunai)}</strong>
          <small>{trx.filter(t => t.cara === 'tunai').length} transaksi</small></article>
        <article className="tile"><span className="label">Kasbon baru</span>
          <strong className="angka" style={{ fontSize: 22 }}>{rp(kasbon)}</strong>
          <small>tidak menambah kas</small></article>
        <article className="tile tile-lebar"><span className="label">Kas seharusnya sekarang</span>
          <strong className="angka" style={{ fontSize: 26 }}>{rp(kasSeharusnya)}</strong>
          <small className="angka">modal {rp(shift.modalAwal)} + tunai {rp(tunai)} + masuk {rp(masuk)} − keluar {rp(keluar)}</small></article>
      </div>
      <h3>Kas masuk / keluar</h3>
      <input className="input angka" type="number" inputMode="numeric" placeholder="Jumlah (Rp)"
        value={jumlah} onChange={e => setJumlah(e.target.value)} />
      <input className="input" placeholder="Keterangan (mis. beli es, ambil owner)"
        value={keterangan} onChange={e => setKeterangan(e.target.value)} style={{ marginTop: 8 }} />
      <div className="tombol-bayar" style={{ marginTop: 10 }}>
        <button className="btn-tunai" onClick={() => catatGerak('masuk')}>+ Masuk</button>
        <button className="btn-kasbon" onClick={() => catatGerak('keluar')}>− Keluar</button>
      </div>
      {gerak.map(g => <p key={g.id} className="angka"><small>
        {g.arah === 'masuk' ? '+' : '−'} {rp(g.jumlah)} · {g.keterangan}</small></p>)}
      <h3>Tutup shift</h3>
      <label className="label">Hitung uang tunai di laci (Rp)</label>
      <input className="input angka" type="number" inputMode="numeric" value={dihitung}
        onChange={e => setDihitung(e.target.value)} />
      {dihitung !== '' && <p className="angka">Selisih: <strong style={{
        color: Number(dihitung) - kasSeharusnya === 0 ? 'var(--primary)' : 'var(--danger)' }}>
        {rp(Number(dihitung) - kasSeharusnya)}</strong></p>}
      <button className="btn-tunai lebar" disabled={dihitung === ''} onClick={tutup}>
        Tutup shift + antre rekap WhatsApp owner</button>
    </section>
  );
}
