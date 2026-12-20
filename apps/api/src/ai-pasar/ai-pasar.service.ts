import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { SUMBER_BERITA, SUMBER_RESMI, JADWAL_WIB } from './sumber';
import { ekstrakGroq } from './groq';
import { teksDariHtml, validasi } from './validasi';
import type { HargaPasar, HasilFetch } from './tipe';
import { fetchBeritaAman } from '../keamanan/ssrf';

/**
 * Pipeline AI Pasar: fetch terjadwal -> ekstraksi Groq (sumber tak terstruktur)
 * -> validasi programatis -> simpan deret waktu. AI tidak pernah mengubah harga
 * jual; hasil hanya acuan untuk layar Harga Hari Ini.
 * Penyimpanan: tabel harga_pasar di Supabase bila SUPABASE_SERVICE_KEY diatur,
 * selain itu memori proses (mode pengembangan, ditandai jelas di status).
 */
@Injectable()
export class AiPasarService implements OnModuleInit {
  private readonly log = new Logger(AiPasarService.name);
  private terakhir: HasilFetch | null = null;
  private simpanan: HargaPasar[] = [];

  onModuleInit() {
    // Penjadwal sederhana: cek tiap menit, jalan pada jam WIB yang dikonfigurasi.
    let jalanTerakhir = '';
    setInterval(() => {
      const wib = new Date(Date.now() + 7 * 3600000);
      const jam = `${String(wib.getUTCHours()).padStart(2, '0')}:${String(wib.getUTCMinutes()).padStart(2, '0')}`;
      const kunci = `${wib.toISOString().slice(0, 10)} ${jam}`;
      if (JADWAL_WIB.includes(jam) && jalanTerakhir !== kunci) {
        jalanTerakhir = kunci;
        this.fetchSemua().catch((e) => this.log.error(e));
      }
    }, 60000);
    this.log.log(`AI Pasar terjadwal ${JADWAL_WIB.join(', ')} WIB`);
  }

  status() {
    return {
      jadwalWib: JADWAL_WIB,
      penyimpanan: process.env.SUPABASE_SERVICE_KEY ? 'supabase.harga_pasar' : 'memori (pengembangan)',
      groqTerkonfigurasi: Boolean(process.env.GROQ_API_KEY),
      sumberResmi: SUMBER_RESMI,
      fetchTerakhir: this.terakhir
        ? { selesaiPada: this.terakhir.selesaiPada, sumber: this.terakhir.sumber }
        : null,
      jumlahTersimpan: this.simpanan.length,
    };
  }

  hargaTerbaru() { return this.simpanan; }
  antreanReview() { return this.simpanan.filter((h) => h.status === 'perlu_review'); }

  async fetchSemua(): Promise<HasilFetch> {
    const mulai = new Date().toISOString();
    const hasil: HasilFetch = { mulaiPada: mulai, selesaiPada: mulai, sumber: [], harga: [] };
    for (const s of SUMBER_BERITA) {
      try {
        const harga = await this.fetchBerita(s.url, s.nama, s.wilayah);
        hasil.harga.push(...harga);
        hasil.sumber.push({ nama: s.nama, status: 'ok', jumlah: harga.length });
      } catch (e) {
        hasil.sumber.push({ nama: s.nama, status: 'gagal', jumlah: 0,
          catatan: 'fetch/ekstraksi gagal (detail di log server)' }); this.log.error(e instanceof Error ? e.message : 'fetch gagal');
      }
    }
    for (const s of SUMBER_RESMI)
      hasil.sumber.push({ nama: s.nama, status: s.status, jumlah: 0, catatan: s.catatan });
    hasil.selesaiPada = new Date().toISOString();
    this.terakhir = hasil;
    await this.simpan(hasil.harga);
    return hasil;
  }

  async fetchBerita(url: string, nama: string, wilayah: string): Promise<HargaPasar[]> {
    const teks = teksDariHtml(await fetchBeritaAman(url));
    const eks = await ekstrakGroq(teks);
    return validasi(eks.item, {
      sumber: nama, urlSumber: url, wilayah: eks.wilayah ?? wilayah,
      pasar: eks.pasar, tanggalData: eks.tanggal ?? new Date().toISOString().slice(0, 10),
    });
  }

  private async simpan(harga: HargaPasar[]) {
    this.simpanan = [...harga, ...this.simpanan].slice(0, 500);
    const kunci = process.env.SUPABASE_SERVICE_KEY;
    const url = process.env.SUPABASE_URL;
    if (!kunci || !url || !harga.length) return;
    const baris = harga.map((h) => ({
      komoditas: h.komoditas, harga: h.harga, satuan: h.satuan, wilayah: h.wilayah,
      sumber: h.sumber, tanggal_data: h.tanggalData, diambil_pada: h.diambilPada,
    }));
    const res = await fetch(`${url}/rest/v1/harga_pasar`, { signal: AbortSignal.timeout(8000),
      method: 'POST',
      headers: { apikey: kunci, Authorization: `Bearer ${kunci}`,
        'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(baris),
    });
    if (!res.ok) this.log.error(`Simpan harga_pasar gagal ${res.status}`);
  }
}
