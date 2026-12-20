// Katalog awal kedai sayur (template; harga contoh hari ini, diganti layar Harga Hari Ini).
// Satuan jual: 'kg' ditimbang manual, 'ikat'/'butir' dihitung.
export interface Produk {
  id: string; nama: string; ikon: string; kategori: string;
  satuan: 'kg' | 'ikat' | 'butir'; harga: number; // rupiah per satuan
  sering?: boolean; habis?: boolean;
}
export const KATEGORI = ['Sering dibeli', 'Sayur daun', 'Cabai & bawang', 'Sayur buah', 'Umbi & akar'];
export const KATALOG: Produk[] = [
  { id:'cabai-merah', nama:'Cabai merah', ikon:'🌶️', kategori:'Cabai & bawang', satuan:'kg', harga:75000, sering:true },
  { id:'cabai-rawit', nama:'Cabai rawit', ikon:'🌶️', kategori:'Cabai & bawang', satuan:'kg', harga:65000, sering:true },
  { id:'bawang-merah', nama:'Bawang merah', ikon:'🧅', kategori:'Cabai & bawang', satuan:'kg', harga:45000, sering:true },
  { id:'bawang-putih', nama:'Bawang putih', ikon:'🧄', kategori:'Cabai & bawang', satuan:'kg', harga:32000, sering:true },
  { id:'tomat', nama:'Tomat', ikon:'🍅', kategori:'Sayur buah', satuan:'kg', harga:24000, sering:true },
  { id:'kangkung', nama:'Kangkung', ikon:'🥬', kategori:'Sayur daun', satuan:'ikat', harga:3000, sering:true },
  { id:'bayam', nama:'Bayam', ikon:'🌿', kategori:'Sayur daun', satuan:'ikat', harga:3000, sering:true },
  { id:'sawi', nama:'Sawi hijau', ikon:'🥬', kategori:'Sayur daun', satuan:'ikat', harga:4000 },
  { id:'kemangi', nama:'Kemangi', ikon:'🌿', kategori:'Sayur daun', satuan:'ikat', harga:2000 },
  { id:'daun-bawang', nama:'Daun bawang', ikon:'🌱', kategori:'Sayur daun', satuan:'ikat', harga:3000 },
  { id:'terong', nama:'Terong ungu', ikon:'🍆', kategori:'Sayur buah', satuan:'kg', harga:12000 },
  { id:'timun', nama:'Timun', ikon:'🥒', kategori:'Sayur buah', satuan:'kg', harga:10000 },
  { id:'labu-siam', nama:'Labu siam', ikon:'🍐', kategori:'Sayur buah', satuan:'butir', harga:4000 },
  { id:'jagung', nama:'Jagung manis', ikon:'🌽', kategori:'Sayur buah', satuan:'butir', harga:5000 },
  { id:'kentang', nama:'Kentang', ikon:'🥔', kategori:'Umbi & akar', satuan:'kg', harga:16000, sering:true },
  { id:'wortel', nama:'Wortel', ikon:'🥕', kategori:'Umbi & akar', satuan:'kg', harga:14000 },
  { id:'ubi', nama:'Ubi jalar', ikon:'🍠', kategori:'Umbi & akar', satuan:'kg', harga:9000 },
  { id:'lengkuas', nama:'Lengkuas', ikon:'🫚', kategori:'Umbi & akar', satuan:'kg', harga:20000 },
  { id:'jahe', nama:'Jahe', ikon:'🫚', kategori:'Umbi & akar', satuan:'kg', harga:28000 },
  { id:'kunyit', nama:'Kunyit', ikon:'🫚', kategori:'Umbi & akar', satuan:'kg', harga:18000 },
];
export const PELANGGAN_KASBON = [
  { id:'p1', nama:'Bu Aminah', piutang:45000, limit:200000 },
  { id:'p2', nama:'Pak Rahman', piutang:120000, limit:150000 },
  { id:'p3', nama:'Bu Sari', piutang:0, limit:100000 },
];
