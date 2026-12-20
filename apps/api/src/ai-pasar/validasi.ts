import type { HargaPasar } from './tipe';

const SATUAN: Record<string, string> = {
  kilogram: 'kg', kg: 'kg', ons: 'ons', ikat: 'ikat', butir: 'butir',
  papan: 'papan', liter: 'liter', buah: 'butir', pcs: 'butir',
};
const RENTANG: Record<string, [number, number]> = {
  kg: [500, 300000], ons: [100, 50000], ikat: [500, 50000],
  butir: [200, 100000], papan: [10000, 150000], liter: [5000, 100000],
};

/** Normalisasi + validasi programatis hasil ekstraksi LLM. Yang mencurigakan
 *  tidak dibuang: ditandai perlu_review untuk antrean tinjauan manusia. */
export function validasi(mentah: Record<string, unknown>[], meta: {
  sumber: string; urlSumber: string; wilayah: string; pasar?: string; tanggalData: string;
}): HargaPasar[] {
  const sekarang = new Date().toISOString();
  return mentah.map((m) => {
    const satuan = SATUAN[String(m.satuan ?? '').toLowerCase()] ?? String(m.satuan ?? '');
    const harga = Number(m.harga);
    const alasan: string[] = [];
    if (!m.komoditas) alasan.push('komoditas kosong');
    if (!RENTANG[satuan]) alasan.push(`satuan tidak dikenal: ${satuan || '(kosong)'}`);
    else if (!(harga >= RENTANG[satuan][0] && harga <= RENTANG[satuan][1]))
      alasan.push(`harga ${harga} di luar rentang wajar per ${satuan}`);
    const umurHari = (Date.now() - new Date(meta.tanggalData).getTime()) / 86400000;
    if (umurHari > 7) alasan.push(`data berumur ${Math.floor(umurHari)} hari (basi)`);
    return {
      komoditas: String(m.komoditas ?? '').toLowerCase().trim(),
      harga, satuan, wilayah: meta.wilayah, pasar: meta.pasar,
      tanggalData: meta.tanggalData, sumber: meta.sumber, urlSumber: meta.urlSumber,
      diambilPada: sekarang,
      status: alasan.length ? 'perlu_review' : 'valid',
      alasanReview: alasan.join('; ') || undefined,
    } as HargaPasar;
  });
}

export function teksDariHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim().slice(0, 12000);
}
