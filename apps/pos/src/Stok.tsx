import { useEffect, useState } from 'react';
import { KATALOG } from './katalog';
import { db, type Batch, type Susut } from './db';
import { konsumsiFifo } from '@tampah/shared';

const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const umurHari = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

export default function Stok() {
  const [batch, setBatch] = useState<Batch[]>([]);
  const [susut, setSusut] = useState<Susut[]>([]);
  const [produkId, setProdukId] = useState(KATALOG[0].id);
  const [qty, setQty] = useState('');
  const [hargaBeli, setHargaBeli] = useState('');
  const [supplier, setSupplier] = useState('Pasar Induk Bina Usaha');
  const [caraBayar, setCaraBayar] = useState<'tunai' | 'utang'>('tunai');
  const [alasan, setAlasan] = useState('layu');
  const [pesan, setPesan] = useState('');
  const produk = KATALOG.find(p => p.id === produkId)!;

  async function muat() {
    setBatch(await db.batch.orderBy('masukPada').toArray());
    setSusut(await db.susut.orderBy('pada').reverse().limit(8).toArray());
  }
  useEffect(() => { muat(); }, []);

  async function catatBeli() {
    const q = Number(qty), h = Number(hargaBeli);
    if (!(q > 0 && h > 0)) return;
    const b: Batch = { id: crypto.randomUUID(), produkId, nama: produk.nama, satuan: produk.satuan,
      qtyAwal: q, sisa: q, hargaBeli: h, supplier, caraBayar, masukPada: new Date().toISOString() };
    await db.transaction('rw', db.batch, db.outbox, async () => {
      await db.batch.add(b);
      await db.outbox.add({ operationId: b.id, tipe: 'pembelian_baru',
        payload: b as unknown as Record<string, unknown>,
        dibuatPada: b.masukPada, urutanPerangkat: Date.now() });
    });
    setPesan(`Batch ${produk.nama} ${q} ${produk.satuan} @ ${rp(h)} tercatat${caraBayar === 'utang' ? ' (utang supplier)' : ''}. Harga beli ini jadi acuan Harga Hari Ini.`);
    setQty(''); setHargaBeli(''); muat();
  }

  async function catatSusut() {
    const q = Number(qty);
    if (!(q > 0)) return;
    const batches = batch.filter(b => b.produkId === produkId);
    const hasil = konsumsiFifo(batches, q);
    const s: Susut = { id: crypto.randomUUID(), produkId, nama: produk.nama, qty: q,
      satuan: produk.satuan, alasan, nilaiModal: hasil.modal, pada: new Date().toISOString() };
    await db.transaction('rw', db.batch, db.susut, db.outbox, async () => {
      for (const [id, sisa] of hasil.sisaBaru) await db.batch.update(id, { sisa });
      await db.susut.add(s);
      await db.outbox.add({ operationId: s.id, tipe: 'susut',
        payload: s as unknown as Record<string, unknown>,
        dibuatPada: s.pada, urutanPerangkat: Date.now() });
    });
    setPesan(`Susut ${produk.nama} ${q} ${produk.satuan} (${alasan}) senilai modal ${rp(hasil.modal)} tercatat.`);
    setQty(''); muat();
  }

  const perProduk = KATALOG.map(p => {
    const bs = batch.filter(b => b.produkId === p.id && b.sisa > 0);
    const sisa = bs.reduce((a, b) => a + b.sisa, 0);
    const nilai = bs.reduce((a, b) => a + b.sisa * b.hargaBeli, 0);
    return { p, bs, sisa, nilai };
  }).filter(x => x.sisa > 0);
  const utang = batch.filter(b => b.caraBayar === 'utang')
    .reduce((a, b) => a + b.qtyAwal * b.hargaBeli, 0);

  return (
    <section className="panel">
      <h2>📦 Pembelian & stok FIFO</h2>
      {pesan && <div className="banner-sukses">{pesan}</div>}
      <label className="label">Komoditas</label>
      <select className="input" value={produkId} onChange={e => setProdukId(e.target.value)}>
        {KATALOG.map(p => <option key={p.id} value={p.id}>{p.ikon} {p.nama} ({p.satuan})</option>)}
      </select>
      <label className="label">Jumlah beli ({produk.satuan})</label>
      <input className="input angka" type="number" inputMode="decimal" value={qty}
        onChange={e => setQty(e.target.value)} placeholder="mis. 10" />
      <label className="label">Harga beli per {produk.satuan} (Rp)</label>
      <input className="input angka" type="number" inputMode="numeric" value={hargaBeli}
        onChange={e => setHargaBeli(e.target.value)} placeholder="mis. 60000" />
      {Number(qty) > 0 && Number(hargaBeli) > 0 &&
        <p className="angka">Total belanja: <strong>{rp(Number(qty) * Number(hargaBeli))}</strong></p>}
      <label className="label">Supplier / pasar</label>
      <input className="input" value={supplier} onChange={e => setSupplier(e.target.value)} />
      <div className="chip-baris">
        <button className={'chip' + (caraBayar === 'tunai' ? ' aktif' : '')}
          onClick={() => setCaraBayar('tunai')}>Bayar tunai</button>
        <button className={'chip' + (caraBayar === 'utang' ? ' aktif' : '')}
          onClick={() => setCaraBayar('utang')}>Utang supplier</button>
      </div>
      <button className="btn-tunai lebar" onClick={catatBeli}>Catat pembelian (batch baru)</button>

      <h3>Susut / rusak</h3>
      <div className="chip-baris">
        {['layu', 'busuk', 'rusak', 'hilang', 'obral'].map(a =>
          <button key={a} className={'chip' + (alasan === a ? ' aktif' : '')}
            onClick={() => setAlasan(a)}>{a}</button>)}
      </div>
      <button className="btn-kasbon lebar" onClick={catatSusut}>
        Catat susut {produk.nama} sebanyak jumlah di atas</button>

      <h3>Stok sekarang {utang > 0 && <small>· utang supplier tercatat {rp(utang)}</small>}</h3>
      {perProduk.length === 0 && <p>Belum ada stok. Catat pembelian pertama dari pasar induk.</p>}
      {perProduk.map(({ p, bs, sisa, nilai }) => (
        <article key={p.id} className="tile" style={{ marginBottom: 10 }}>
          <div className="tile-kepala"><strong>{p.ikon} {p.nama}</strong>
            <strong className="angka">{+sisa.toFixed(2)} {p.satuan}</strong></div>
          <small className="angka">Nilai modal {rp(nilai)} · {bs.length} batch (FIFO: tertua keluar dulu)</small>
          {bs.map(b => <p key={b.id} className="angka" style={{ margin: '4px 0' }}><small>
            {new Date(b.masukPada).toLocaleDateString('id-ID')} ({umurHari(b.masukPada)} hari) ·
            sisa {+b.sisa.toFixed(2)}/{b.qtyAwal} {b.satuan} @ {rp(b.hargaBeli)} · {b.supplier}
            {b.caraBayar === 'utang' ? ' · utang' : ''}</small></p>)}
        </article>))}
      {susut.length > 0 && <><h3>Susut terakhir</h3>
        {susut.map(s => <p key={s.id} className="angka"><small>
          {new Date(s.pada).toLocaleString('id-ID')} · {s.nama} {s.qty} {s.satuan} ({s.alasan}) · {rp(s.nilaiModal)}
        </small></p>)}</>}
    </section>
  );
}
