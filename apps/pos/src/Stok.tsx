import { useEffect, useState } from 'react';
import { KATALOG } from './katalog';
import { db, type Batch, type Susut } from './db';
import { konsumsiFifo } from '@tampah/shared';
import { Banner } from './ui';
import { Boxes, PackageMinus, PackagePlus, TriangleAlert } from 'lucide-react';

const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const umurHari = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

export default function Stok() {
  const [batch, setBatch] = useState<Batch[] | null>(null);
  const [susut, setSusut] = useState<Susut[]>([]);
  const [produkId, setProdukId] = useState(KATALOG[0].id);
  const [qty, setQty] = useState('');
  const [qtySusut, setQtySusut] = useState('');
  const [konfirmasiSusut, setKonfirmasiSusut] = useState(false);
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
    const q = Number(qtySusut);
    if (!(q > 0)) return;
    const batches = (batch ?? []).filter(b => b.produkId === produkId);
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
    setQtySusut(''); setKonfirmasiSusut(false); muat();
  }

  const perProduk = KATALOG.map(p => {
    const bs = (batch ?? []).filter(b => b.produkId === p.id && b.sisa > 0);
    const sisa = bs.reduce((a, b) => a + b.sisa, 0);
    const nilai = bs.reduce((a, b) => a + b.sisa * b.hargaBeli, 0);
    return { p, bs, sisa, nilai };
  }).filter(x => x.sisa > 0);
  const utang = (batch ?? []).filter(b => b.caraBayar === 'utang')
    .reduce((a, b) => a + b.qtyAwal * b.hargaBeli, 0);
  const nilaiStok = perProduk.reduce((a, x) => a + x.nilai, 0);
  const jumlahBatch = perProduk.reduce((a, x) => a + x.bs.length, 0);
  const menipis = perProduk.filter(x => x.sisa <= (x.p.satuan === 'kg' ? 2 : 10));
  const totalBelanja = Number(qty) > 0 && Number(hargaBeli) > 0
    ? Number(qty) * Number(hargaBeli) : 0;

  return (
    <section className="panel stok">
      <div className="stok-judul">
        <div>
          <h2>Pembelian &amp; stok FIFO</h2>
          <p className="stok-sub">Catat belanja pasar pagi, pantau sisa batch, dan susut — tertua keluar dulu.</p>
        </div>
      </div>
      {pesan && <Banner onTutup={() => setPesan('')}>{pesan}</Banner>}

      <div className="bento stok-ringkas" aria-label="Ringkasan stok">
        <article className="tile tile-hero">
          <span className="label">Nilai stok sekarang (modal)</span>
          <span className="nilai-hero angka">{batch === null ? '…' : rp(nilaiStok)}</span>
          <small>{batch === null ? 'Memuat stok…'
            : perProduk.length === 0 ? 'Belum ada stok tercatat'
            : `${perProduk.length} komoditas · ${jumlahBatch} batch aktif`}</small>
        </article>
        <article className="tile">
          <span className="label">Stok menipis</span>
          <span className="nilai angka">{batch === null ? '…' : `${menipis.length} item`}</span>
          <small>{menipis.length === 0 ? 'Semua stok di atas ambang tipis'
            : menipis.slice(0, 3).map(x => x.p.nama).join(', ')
              + (menipis.length > 3 ? ` +${menipis.length - 3} lainnya` : '')}</small>
        </article>
        <article className="tile">
          <span className="label">Utang supplier</span>
          <span className="nilai angka">{batch === null ? '…' : rp(utang)}</span>
          <small>{utang > 0 ? 'Dari pembelian tercatat utang' : 'Tidak ada utang tercatat'}</small>
        </article>
      </div>

      <div className="stok-grid">
        <article className="tile kartu-form">
          <div className="kartu-kepala">
            <span className="kartu-ikon"><PackagePlus size={22} aria-hidden /></span>
            <div>
              <h3>Catat pembelian</h3>
              <small>Batch baru masuk stok; harga beli jadi acuan Harga Hari Ini.</small>
            </div>
          </div>
          <label className="label" htmlFor="stok-komoditas">Komoditas</label>
          <select id="stok-komoditas" className="input" value={produkId} onChange={e => setProdukId(e.target.value)}>
            {KATALOG.map(p => <option key={p.id} value={p.id}>{p.ikon} {p.nama} ({p.satuan})</option>)}
          </select>
          <div className="form-dua">
            <div>
              <label className="label" htmlFor="stok-qty">Jumlah beli ({produk.satuan})</label>
              <input id="stok-qty" className="input" type="number" inputMode="decimal" value={qty}
                onChange={e => setQty(e.target.value)} placeholder="mis. 10" />
            </div>
            <div>
              <label className="label" htmlFor="stok-harga">Harga beli per {produk.satuan} (Rp)</label>
              <input id="stok-harga" className="input" type="number" inputMode="numeric" value={hargaBeli}
                onChange={e => setHargaBeli(e.target.value)} placeholder="mis. 60000" />
            </div>
          </div>
          {totalBelanja > 0
            ? <p className="total-belanja angka"><span>Total belanja</span><strong>{rp(totalBelanja)}</strong></p>
            : <p className="total-belanja kosong"><span>Total belanja</span><span>isi jumlah &amp; harga</span></p>}
          <label className="label" htmlFor="stok-supplier">Supplier / pasar</label>
          <input id="stok-supplier" className="input" value={supplier} onChange={e => setSupplier(e.target.value)} />
          <div className="chip-baris" role="group" aria-label="Cara bayar pembelian">
            <button className={'chip' + (caraBayar === 'tunai' ? ' aktif' : '')}
              aria-pressed={caraBayar === 'tunai'}
              onClick={() => setCaraBayar('tunai')}>Bayar tunai</button>
            <button className={'chip' + (caraBayar === 'utang' ? ' aktif' : '')}
              aria-pressed={caraBayar === 'utang'}
              onClick={() => setCaraBayar('utang')}>Utang supplier</button>
          </div>
          <button className="btn-utama lebar" disabled={!(Number(qty) > 0 && Number(hargaBeli) > 0)} onClick={catatBeli}>Catat pembelian (batch baru)</button>
        </article>

        <article className="tile kartu-form kartu-susut">
          <div className="kartu-kepala">
            <span className="kartu-ikon ikon-susut"><PackageMinus size={22} aria-hidden /></span>
            <div>
              <h3>Susut / rusak</h3>
              <small>Untuk komoditas terpilih di kartu pembelian.</small>
            </div>
          </div>
          <p className="komoditas-terpilih"><span aria-hidden>{produk.ikon}</span> {produk.nama}
            <small> · sisa {+(perProduk.find(x => x.p.id === produkId)?.sisa ?? 0).toFixed(2)} {produk.satuan}</small></p>
          <label className="label" htmlFor="stok-qty-susut">Jumlah susut {produk.nama} ({produk.satuan})</label>
          <input id="stok-qty-susut" className="input" type="number" inputMode="decimal" value={qtySusut}
            onChange={e => { setQtySusut(e.target.value); setKonfirmasiSusut(false); }} placeholder="mis. 2" />
          <div className="chip-baris" role="group" aria-label="Alasan susut">
            {['layu', 'busuk', 'rusak', 'hilang', 'obral'].map(a =>
              <button key={a} className={'chip' + (alasan === a ? ' aktif' : '')}
                aria-pressed={alasan === a}
                onClick={() => { setAlasan(a); setKonfirmasiSusut(false); }}>{a}</button>)}
          </div>
          {!konfirmasiSusut
            ? <button className="btn-bahaya lebar" disabled={!(Number(qtySusut) > 0)}
                onClick={() => setKonfirmasiSusut(true)}>Catat susut {produk.nama}</button>
            : <>
                <Banner jenis="peringatan">Susut {produk.nama} {qtySusut} {produk.satuan} ({alasan}),
                  modal FIFO {rp(konsumsiFifo((batch ?? []).filter(b => b.produkId === produkId), Number(qtySusut)).modal)}.
                  Stok berkurang dari batch tertua.</Banner>
                <button className="btn-bahaya lebar" onClick={catatSusut}>Ya, catat susut</button>
                <button className="btn-ghost lebar" onClick={() => setKonfirmasiSusut(false)}>Batal</button>
              </>}
        </article>
      </div>

      <article className="tile kartu-form stok-sekarang">
        <div className="kartu-kepala">
          <span className="kartu-ikon"><Boxes size={22} aria-hidden /></span>
          <div>
            <h3>Stok sekarang</h3>
            <small>{perProduk.length === 0 ? 'Batch aktif per komoditas, tertua keluar dulu (FIFO).'
              : `${perProduk.length} komoditas · nilai modal ${rp(nilaiStok)}${utang > 0 ? ` · utang supplier ${rp(utang)}` : ''}`}</small>
          </div>
        </div>
        {batch === null && <p className="memuat-teks">Memuat stok…</p>}
        {batch !== null && perProduk.length === 0 &&
          <div className="stok-kosong">
            <span className="stok-kosong-ikon" aria-hidden>🧺</span>
            <p><strong>Belum ada stok.</strong><br />
            <small>Catat pembelian pertama dari pasar induk lewat kartu di atas — stok, nilai modal, dan umur batch akan tampil di sini.</small></p>
          </div>}
        <div className="grid-stok">
          {perProduk.map(({ p, bs, sisa, nilai }) => {
            const tipis = sisa <= (p.satuan === 'kg' ? 2 : 10);
            return (
            <article key={p.id} className="tile tile-stok">
              <div className="tile-kepala">
                <strong><span className="stok-emoji" aria-hidden>{p.ikon}</span> {p.nama}</strong>
                {tipis && <span className="lencana lencana-umur-tua">
                  <TriangleAlert size={13} className="ikon-teks" aria-hidden /> menipis</span>}
              </div>
              <span className="nilai angka">{+sisa.toFixed(2)} <small>{p.satuan}</small></span>
              <small>Nilai modal {rp(nilai)} · {bs.length} batch (FIFO: tertua keluar dulu)</small>
              {bs.map(b => { const umur = umurHari(b.masukPada);
                const persen = b.qtyAwal > 0 ? Math.max(0, Math.min(100, b.sisa / b.qtyAwal * 100)) : 0;
                return (
                <div key={b.id} className="baris-batch">
                  <div className="baris-audit">
                    <span>{new Date(b.masukPada).toLocaleDateString('id-ID')}{' '}
                      {umur >= 4 ? <span className="lencana lencana-umur-busuk">{umur} hari</span>
                        : umur >= 2 ? <span className="lencana lencana-umur-tua">{umur} hari</span>
                        : <small>{umur} hari</small>}
                      <br /><small>{b.supplier}{b.caraBayar === 'utang' ? ' · utang' : ''}</small></span>
                    <span className="angka">sisa {+b.sisa.toFixed(2)}/{b.qtyAwal} {b.satuan}<br />
                      <small>@ {rp(b.hargaBeli)}</small></span>
                  </div>
                  <div className="bar-sisa" role="img"
                    aria-label={`Sisa batch ${Math.round(persen)} persen`}>
                    <i style={{ width: persen + '%' }} />
                  </div>
                </div>); })}
            </article>); })}
        </div>
        {susut.length > 0 && <div className="susut-terakhir">
          <h3>Susut terakhir</h3>
          {susut.map(s => <div key={s.id} className="baris-audit angka">
            <span>{s.nama} {s.qty} {s.satuan} <small>({s.alasan})</small><br />
              <small>{new Date(s.pada).toLocaleString('id-ID')}</small></span>
            <strong>{rp(s.nilaiModal)}</strong>
          </div>)}
        </div>}
      </article>
    </section>
  );
}
