import { useEffect, useState } from 'react';
import { db, shiftAktif, type KasGerak, type Shift as ShiftT, type Transaksi } from './db';
import { Clock3 } from 'lucide-react';
import { Banner, Skeleton } from './ui';

const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');

export default function Shift() {
  const [shift, setShift] = useState<ShiftT | null | undefined>(undefined);
  const [konfirmasiTutup, setKonfirmasiTutup] = useState(false);
  const [lihatRiwayat, setLihatRiwayat] = useState(false);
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
    const s = await shiftAktif(); setShift(s ?? null);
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
    setKonfirmasiTutup(false);
    setPesan('Shift ditutup. Rekap masuk antrean WhatsApp owner (terkirim sekali saat online).');
    setDihitung(''); muat();
  }

  if (shift === undefined) return (
    <section className="panel"><h2>Shift</h2><Skeleton jumlah={2} /></section>);

  const elemenRiwayat = riwayat.length > 0 && (
    <>
      <button className="btn-ghost lebar" aria-expanded={lihatRiwayat}
        onClick={() => setLihatRiwayat(!lihatRiwayat)}>
        {lihatRiwayat ? 'Sembunyikan riwayat shift' : `Riwayat shift (${riwayat.length})`}</button>
      {lihatRiwayat && riwayat.map(s => (
        <article key={s.id} className="tile riwayat-shift" style={{ marginTop: 12 }}>
          <strong>{s.kasir}</strong> · {new Date(s.dibukaPada).toLocaleDateString('id-ID')}
          <p><small>Selisih {rp(s.selisih ?? 0)} · WA owner: {s.statusWa}</small></p>
          <pre>{s.rekapWa}</pre>
        </article>))}
    </>);

  if (!shift) return (
    <section className="panel">
      <h2><Clock3 size={22} style={{ verticalAlign: -3 }} /> Buka shift</h2>
      {pesan && <Banner onTutup={() => setPesan('')}>{pesan}</Banner>}
      <label className="label" htmlFor="shift-kasir">Nama kasir</label>
      <input id="shift-kasir" className="input" value={kasir} onChange={e => setKasir(e.target.value)} placeholder="mis. Sari" />
      <label className="label" htmlFor="shift-modal">Modal awal / uang kembalian (Rp)</label>
      <input id="shift-modal" className="input" type="number" inputMode="numeric" value={modal}
        onChange={e => setModal(e.target.value)} />
      <button className="btn-utama lebar" disabled={!kasir.trim()} onClick={buka}>Buka shift</button>
      {elemenRiwayat}
    </section>);

  return (
    <section className="panel">
      <h2><Clock3 size={22} style={{ verticalAlign: -3 }} /> Shift {shift.kasir}</h2>
      {pesan && <Banner onTutup={() => setPesan('')}>{pesan}</Banner>}
      <p className="label">Dibuka {new Date(shift.dibukaPada).toLocaleString('id-ID')}</p>
      <div className="bento">
        <article className="tile"><span className="label">Tunai masuk</span>
          <strong className="nilai">{rp(tunai)}</strong>
          <small>{trx.filter(t => t.cara === 'tunai').length} transaksi</small></article>
        <article className="tile"><span className="label">Kasbon baru</span>
          <strong className="nilai">{rp(kasbon)}</strong>
          <small>tidak menambah kas</small></article>
        <article className="tile tile-hero"><span className="label terang">Kas seharusnya sekarang</span>
          <strong className="nilai-hero">{rp(kasSeharusnya)}</strong>
          <small>modal {rp(shift.modalAwal)} + tunai {rp(tunai)} + masuk {rp(masuk)} − keluar {rp(keluar)}</small></article>
      </div>
      <h3>Kas masuk / keluar</h3>
      <label className="label" htmlFor="kas-jumlah">Jumlah (Rp)</label>
      <input id="kas-jumlah" className="input" type="number" inputMode="numeric" placeholder="mis. 20000"
        value={jumlah} onChange={e => setJumlah(e.target.value)} />
      <label className="label" htmlFor="kas-keterangan">Keterangan</label>
      <input id="kas-keterangan" className="input" placeholder="mis. beli es, ambil owner"
        value={keterangan} onChange={e => setKeterangan(e.target.value)} />
      <div className="tombol-bayar" style={{ marginTop: 10 }}>
        <button className="btn-utama" disabled={!(Number(jumlah) > 0)}
          onClick={() => catatGerak('masuk')}>+ Masuk</button>
        <button className="btn-bahaya" disabled={!(Number(jumlah) > 0)}
          onClick={() => catatGerak('keluar')}>− Keluar</button>
      </div>
      {!(Number(jumlah) > 0) && <small>Isi jumlah dulu untuk mencatat kas masuk/keluar.</small>}
      {gerak.map(g => <p key={g.id} className="angka"><small>
        {g.arah === 'masuk' ? '+' : '−'} {rp(g.jumlah)} · {g.keterangan}</small></p>)}
      <h3>Tutup shift</h3>
      <label className="label" htmlFor="kas-dihitung">Hitung uang tunai di laci (Rp)</label>
      <input id="kas-dihitung" className="input" type="number" inputMode="numeric" value={dihitung}
        onChange={e => setDihitung(e.target.value)} />
      {dihitung !== '' && <p className="angka">Selisih: <strong style={{
        color: Number(dihitung) - kasSeharusnya === 0 ? 'var(--primary)' : 'var(--danger)' }}>
        {rp(Number(dihitung) - kasSeharusnya)}</strong></p>}
      {!konfirmasiTutup
        ? <button className="btn-utama lebar" disabled={dihitung === ''}
            onClick={() => setKonfirmasiTutup(true)}>
            Tutup shift + antre rekap WhatsApp owner</button>
        : <>
            <Banner jenis="peringatan">Tutup shift {shift.kasir}? Kas dihitung {rp(Number(dihitung))},
              seharusnya {rp(kasSeharusnya)}, selisih {rp(Number(dihitung) - kasSeharusnya)}.
              Rekap terkirim ke WhatsApp owner dan tidak bisa diubah.</Banner>
            <button className="btn-utama lebar" onClick={tutup}>Ya, tutup shift</button>
            <button className="btn-ghost lebar" onClick={() => setKonfirmasiTutup(false)}>Batal</button>
          </>}
      {elemenRiwayat}
    </section>
  );
}
