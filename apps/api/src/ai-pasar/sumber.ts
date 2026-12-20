// Konfigurasi sumber AI Pasar. Sumber resmi terstruktur menunggu verifikasi
// akses/ketentuan (Fase 0): jangan scrape diam-diam sebelum izin jelas.
export interface SumberBerita { nama: string; url: string; wilayah: string }
export const SUMBER_BERITA: SumberBerita[] = [
  {
    nama: 'Berita lokal Meulaboh (Kupasan)',
    url: 'https://kupasan.com/news/jelang-nataru-harga-bahan-pokok-di-pasar-bina-usaha-meulaboh-mulai-merangkak-naik/index.html',
    wilayah: 'Meulaboh, Aceh Barat',
  },
];
export const SUMBER_RESMI = [
  { nama: 'PIHPS Bank Indonesia (Kota Meulaboh)', status: 'menunggu_verifikasi_akses',
    catatan: 'Titik pantau Meulaboh ada; API publik tidak ditemukan. Minta akses resmi.' },
  { nama: 'Panel Harga Bapanas (Aceh)', status: 'menunggu_verifikasi_akses',
    catatan: 'Baris Aceh Barat perlu diuji di dashboard; ketentuan akses belum jelas.' },
  { nama: 'SP2KP Kemendag (Aceh Barat)', status: 'menunggu_verifikasi_akses',
    catatan: 'Ada unduhan open data; uji baris Aceh Barat + daftar komoditas.' },
];
export const JADWAL_WIB = ['05:30', '12:30', '16:30'];
