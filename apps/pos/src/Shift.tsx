import { useEffect, useState } from 'react';
import { History, LockKeyhole, MessageCircle, Wallet } from 'lucide-react';
import { db, shiftAktif, type KasGerak, type Shift as ShiftT, type Transaksi } from './db';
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
  const selisihHitung = dihitung === '' ? null : Number(dihitung) - kasSeharusnya;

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
    <section className="panel shift"><h2>Shift</h2><Skeleton jumlah={2} /></section>);

  const elemenRiwayat = riwayat.length > 0 && (
    <section className="tile kartu-form kartu-riwayat" aria-label="Riwayat shift">
      <div className="kartu-kepala">
        <span className="kartu-ikon"><History size={22} aria-hidden /></span>
        <div>
          <h3>Riwayat shift</h3>
          <small>{riwayat.length} shift terakhir yang ditutup</small>
        </div>
        <button className="btn-ghost tombol-riwayat" aria-expanded={lihatRiwayat}
          onClick={() => setLihatRiwayat(!lihatRiwayat)}>
          {lihatRiwayat ? 'Sembunyikan' : 'Lihat'}</button>
      </div>
      {lihatRiwayat && (
        <div className="grid-riwayat">
          {riwayat.map(s => (
            <article key={s.id} className="tile riwayat-shift">
              <div className="riwayat-kepala">
                <div>
                  <strong>{s.kasir}</strong>
                  <small>{new Date(s.dibukaPada).toLocaleDateString('id-ID')}
                    {s.ditutupPada && ` · tutup ${new Date(s.ditutupPada).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`}</small>
                </div>
                <span className={`lencana-wa ${s.statusWa ?? 'menunggu'}`}>
                  <MessageCircle size={14} aria-hidden /> WA {s.statusWa ?? 'menunggu'}</span>
              </div>
              <div className="baris-audit angka">
                <span>Selisih kas</span>
                <strong className={(s.selisih ?? 0) === 0 ? 'selisih-pas' : 'selisih-beda'}>
                  {rp(s.selisih ?? 0)}{(s.selisih ?? 0) === 0 ? ' · pas' : ''}</strong>
              </div>
              <pre>{s.rekapWa}</pre>
            </article>))}
        </div>)}
    </section>);

  if (!shift) return (
    <section className="panel shift">
      <div className="shift-judul">
        <h2>Buka shift</h2>
        <p className="shift-sub">Shift harus dibuka sebelum kasir bisa menerima pembayaran.</p>
      </div>
      {pesan && <Banner onTutup={() => setPesan('')}>{pesan}</Banner>}
      <div className="shift-grid">
        <article className="tile kartu-form">
          <div className="kartu-kepala">
            <span className="kartu-ikon"><Wallet size={22} aria-hidden /></span>
            <div>
              <h3>Mulai shift baru</h3>
              <small>Modal awal adalah uang kembalian di laci.</small>
            </div>
          </div>
          <label className="label" htmlFor="shift-kasir">Nama kasir</label>
          <input id="shift-kasir" className="input" value={kasir} onChange={e => setKasir(e.target.value)} placeholder="mis. Sari" />
          <label className="label" htmlFor="shift-modal">Modal awal / uang kembalian (Rp)</label>
          <input id="shift-modal" className="input" type="number" inputMode="numeric" value={modal}
            onChange={e => setModal(e.target.value)} />
          <button className="btn-utama lebar" disabled={!kasir.trim()} onClick={buka}>Buka shift</button>
        </article>
      </div>
      {elemenRiwayat}
    </section>);

  return (
    <section className="panel shift">
      <div className="shift-judul">
        <h2>Shift {shift.kasir}</h2>
        <p className="shift-sub">Dibuka {new Date(shift.dibukaPada).toLocaleString('id-ID')} ·
          modal awal {rp(shift.modalAwal)}</p>
      </div>
      {pesan && <Banner onTutup={() => setPesan('')}>{pesan}</Banner>}
      <div className="bento shift-ringkas">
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

      <div className="shift-grid">
        <article className="tile kartu-form">
          <div className="kartu-kepala">
            <span className="kartu-ikon"><Wallet size={22} aria-hidden /></span>
            <div>
              <h3>Kas masuk / keluar</h3>
              <small>Di luar penjualan, mis. beli es atau ambil owner.</small>
            </div>
          </div>
          <div className="form-dua">
            <div>
              <label className="label" htmlFor="kas-jumlah">Jumlah (Rp)</label>
              <input id="kas-jumlah" className="input" type="number" inputMode="numeric" placeholder="mis. 20000"
                value={jumlah} onChange={e => setJumlah(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="kas-keterangan">Keterangan</label>
              <input id="kas-keterangan" className="input" placeholder="mis. beli es, ambil owner"
                value={keterangan} onChange={e => setKeterangan(e.target.value)} />
            </div>
          </div>
          <div className="tombol-bayar tombol-gerak-kas">
            <button className="btn-utama" disabled={!(Number(jumlah) > 0)}
              onClick={() => catatGerak('masuk')}>+ Masuk</button>
            <button className="btn-bahaya" disabled={!(Number(jumlah) > 0)}
              onClick={() => catatGerak('keluar')}>− Keluar</button>
          </div>
          {!(Number(jumlah) > 0) && <small>Isi jumlah dulu untuk mencatat kas masuk/keluar.</small>}

          <div className="gerak-riwayat">
            <div className="baris-audit gerak-total angka">
              <span>Gerakan kas shift ini</span>
              <strong>+{rp(masuk)} · <span className="selisih-beda">−{rp(keluar)}</span></strong>
            </div>
            {gerak.length === 0
              ? <p className="gerak-kosong">Belum ada kas masuk/keluar di luar penjualan.</p>
              : [...gerak].reverse().map(g => (
                <div key={g.id} className="baris-audit angka">
                  <span>{g.keterangan}
                    <small> · {new Date(g.pada).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</small></span>
                  <strong className={g.arah === 'masuk' ? 'selisih-pas' : 'selisih-beda'}>
                    {g.arah === 'masuk' ? '+' : '−'} {rp(g.jumlah)}</strong>
                </div>))}
          </div>
        </article>

        <article className="tile kartu-form">
          <div className="kartu-kepala">
            <span className="kartu-ikon"><LockKeyhole size={22} aria-hidden /></span>
            <div>
              <h3>Tutup shift</h3>
              <small>Hitung laci, selisih langsung terlihat.</small>
            </div>
          </div>
          <label className="label" htmlFor="kas-dihitung">Hitung uang tunai di laci (Rp)</label>
          <input id="kas-dihitung" className="input" type="number" inputMode="numeric" value={dihitung}
            onChange={e => setDihitung(e.target.value)} />
          <div className={`blok-selisih angka ${selisihHitung === null ? 'kosong' : selisihHitung === 0 ? 'pas' : 'beda'}`}
            aria-live="polite">
            <span>{selisihHitung === null ? 'Selisih vs seharusnya' : selisihHitung === 0 ? 'Selisih · pas' : 'Selisih · periksa'}</span>
            <strong>{selisihHitung === null ? rp(kasSeharusnya) : rp(selisihHitung)}</strong>
          </div>
          {selisihHitung === null && <small>Angka di atas kas yang seharusnya ada di laci.</small>}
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
        </article>
      </div>

      {elemenRiwayat}
    </section>
  );
}
