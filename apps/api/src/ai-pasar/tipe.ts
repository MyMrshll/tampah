export interface HargaPasar {
  komoditas: string; harga: number; satuan: string;
  wilayah: string; pasar?: string; tanggalData: string;
  sumber: string; urlSumber: string; diambilPada: string;
  status: 'valid' | 'perlu_review'; alasanReview?: string;
}
export interface HasilFetch {
  mulaiPada: string; selesaiPada: string;
  sumber: { nama: string; status: string; jumlah: number; catatan?: string }[];
  harga: HargaPasar[];
}
