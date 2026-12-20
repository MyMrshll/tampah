# Verifikasi Sumber Harga Meulaboh — Fase 0 Tampah

**Tanggal verifikasi:** 20 Desember 2026
**Wilayah:** Meulaboh, Kabupaten Aceh Barat, Aceh — pasar acuan Pasar Induk Bina Usaha Meulaboh
**Tujuan:** memastikan sumber data AI Pasar benar-benar ada, mutakhir, mencakup komoditas kedai sayur, dan bisa diakses secara sah sebelum konektor dibangun.

## Kesimpulan

**Lolos bersyarat.** Acuan resmi wilayah Meulaboh/Aceh tersedia dan mutakhir untuk komoditas strategis (cabai, bawang), tetapi **tidak ada sumber resmi harian untuk sayur daun** (kangkung, bayam, sawi, kemangi) dan **belum ditemukan API resmi publik** dari PIHPS/Bapanas/SP2KP. Karena itu:

1. Harga beli sendiri dari Pasar Bina Usaha adalah acuan utama saran harga.
2. PIHPS titik Meulaboh + Panel Bapanas Aceh + SP2KP Aceh Barat adalah acuan pembanding komoditas strategis.
3. Berita lokal Pasar Bina Usaha hanya pelengkap tidak teratur (ekstraksi Groq), bukan sumber harian yang dijanjikan.
4. Sebelum konektor produksi: minta izin/akses data resmi ke BI/Bapanas/Kemendag atau gunakan unduhan data terbuka resmi bila tersedia; jangan membangun di atas scraping yang melanggar syarat layanan.

## Temuan per sumber

### 1. PIHPS Bank Indonesia — `bi.go.id/hargapangan`
- **Status:** hidup dan mutakhir; halaman beranda menampilkan "Harga Rata-Rata dan Perubahan 18 Desember 2026" saat diverifikasi 20 Desember 2026.
- **Wilayah:** filter provinsi + kabupaten/kota; titik pantau **Kota Meulaboh** terkonfirmasi dari data PIHPS yang dikutip pihak ketiga (mis. beras medium I Meulaboh Rp16.000/kg per 16 Des 2026).
- **Komoditas relevan kedai sayur:** bawang merah, bawang putih, cabai merah besar, cabai merah keriting, cabai rawit hijau, cabai rawit merah. Sisanya beras, daging, gula, minyak, telur — di luar katalog kedai pertama.
- **Tidak mencakup:** tomat, kentang, wortel, sayur daun, terong, labu, dll.
- **Akses:** tabel web per komoditas/daerah; API resmi publik tidak ditemukan dalam verifikasi ini. Syarat penggunaan data untuk produk komersial harus dikonfirmasi ke Bank Indonesia.

### 2. Panel Harga Pangan Bapanas — `panelharga.badanpangan.go.id`
- **Status:** hidup dan mutakhir; data 19 Desember 2026 dikutip media pada 20 Desember 2026, diperbarui sepanjang hari (cutoff sekitar 13.00 WIB menurut panduan pengguna).
- **Wilayah:** nasional → provinsi → kabupaten/kota; angka Aceh tersedia (mis. cabai rawit merah Aceh Rp59.000–65.000/kg pada 16–19 Des 2026, termurah nasional). Ketersediaan baris khusus Aceh Barat perlu diuji langsung di dasbor saat pembangunan konektor.
- **Komoditas relevan:** cabai rawit merah, cabai merah keriting, cabai merah besar, bawang merah, bawang putih bonggol (+ komoditas strategis lain di luar katalog).
- **Akses:** dasbor web + aplikasi; katalog Open Data Bapanas mencantumkan Panel Harga Pangan, tetapi dataset unduhan yang ditemukan dalam verifikasi ini adalah data lama (2023). API resmi publik tidak ditemukan.

### 3. SP2KP Kemendag — `sp2kp.kemendag.go.id`
- **Status:** hidup; Kemendag mempromosikannya Nov–Des 2026 sebagai platform publik cek harga bapok: 514 kabupaten/kota, 563 pasar terpantau, 35 komoditas/52 varian, ada unduhan data terbuka dan peta disparitas.
- **Wilayah:** sampai kabupaten/kota, sehingga Aceh Barat termasuk cakupan; baris Aceh Barat spesifik perlu diuji di dasbor.
- **Komoditas relevan:** kelompok bapok termasuk cabai dan bawang; daftar persis 35 komoditas perlu dicatat saat uji dasbor.
- **Akses:** publik; fitur unduhan data terbuka disebut Kemendag — kandidat jalur akses paling sah, format/jadwalnya perlu diverifikasi.

### 4. Sumber lokal Meulaboh / Pasar Bina Usaha
- Pemkab Aceh Barat + Satgas Pangan memantau harga di Pasar Bina Usaha secara berkala (terakhir diberitakan 18 Desember 2026), tetapi **tidak ditemukan publikasi harga harian terstruktur** dari pemda/dinas.
- Media lokal (Kupasan, Meulabohnews, ANTARA via media lain) menerbitkan harga Pasar Bina Usaha secara tidak teratur, biasanya saat harga melonjak: cabai merah Rp75.000/kg dan cabai rawit Rp65.000/kg, tomat Rp24.000/kg, bawang merah Rp45.000/kg (14 Des 2026); cabai Rp80–85 ribu/kg (Okt 2026). Ini satu-satunya sumber publik yang menyebut tomat/kentang/wortel lokal.
- **Peran di Tampah:** bahan ekstraksi Groq pelengkap dengan label sumber+tanggal dan antrean review; tidak boleh dijanjikan sebagai data harian, dan hak cipta teks berita harus dihormati (ekstrak fakta harga + atribusi, bukan menyalin artikel).

### 5. Harga beli sendiri (sumber internal)
- Kasir belanja di Pasar Bina Usaha dan menginput pembelian — data paling relevan untuk margin dan satu-satunya acuan harian sayur daun. Kualitas input pembelian menentukan kualitas saran harga; karena itu input pembelian dibuat semudah mungkin (daftar belanja berulang, harga terakhir terisi otomatis).

## Matriks cakupan komoditas

| Komoditas | PIHPS Meulaboh | Bapanas Aceh | SP2KP Aceh Barat | Berita lokal | Harga beli sendiri |
|---|---|---|---|---|---|
| Cabai merah/rawit | ✓ | ✓ | ✓* | ✓ tidak teratur | ✓ |
| Bawang merah/putih | ✓ | ✓ | ✓* | ✓ tidak teratur | ✓ |
| Tomat, kentang, wortel | — | — | ?* | ✓ tidak teratur | ✓ |
| Sayur daun (kangkung/bayam/sawi) | — | — | — | — | ✓ |
| Terong, labu, jagung, dll. | — | — | ?* | — | ✓ |

\* perlu diuji langsung di dasbor SP2KP/Bapanas untuk baris Aceh Barat dan daftar komoditas persisnya.

## Keputusan desain yang diperkuat verifikasi ini

- Layar Harga Hari Ini menampilkan acuan resmi hanya untuk komoditas yang memang punya acuan; sisanya jujur berlabel "tanpa acuan resmi — saran dari harga beli + margin".
- Jadwal fetch pagi harus memperhitungkan cutoff sumber (data hari berjalan bisa belum final pagi hari; tampilkan tanggal data apa adanya, jangan berpura-pura data pagi ini bila yang tersedia data kemarin).
- Perbedaan antar-sumber itu nyata (pasar sampel berbeda): tampilkan rentang/sumber, bukan satu angka mutlak.
- Fase 0 lanjutan sebelum konektor produksi: (1) uji dasbor Bapanas/SP2KP untuk baris Aceh Barat, (2) cek unduhan data terbuka SP2KP, (3) surat/permintaan akses data resmi ke BI/Bapanas/Kemendag untuk penggunaan komersial SaaS, (4) uji ekstraksi Groq pada satu artikel lokal.

## Sumber verifikasi (20 Desember 2026)

- PIHPS Bank Indonesia, beranda harga pangan: https://www.bi.go.id/hargapangan/home/index/widget
- PIHPS tabel komoditas: https://www.bi.go.id/hargapangan/TabelHarga/PedagangBesarKomoditas
- Open Data Bapanas, katalog Panel Harga Pangan: https://data.badanpangan.go.id/catalogapplications
- Kemendag tentang SP2KP (514 kab/kota, 563 pasar, unduhan data terbuka): promosi resmi Kemendag Nov–Des 2026, situs https://sp2kp.kemendag.go.id/
- Harga Pasar Bina Usaha Meulaboh 14 Des 2026 (Kupasan): https://kupasan.com/news/jelang-nataru-harga-bahan-pokok-di-pasar-bina-usaha-meulaboh-mulai-merangkak-naik/index.html
- Pemantauan harga Pemkab Aceh Barat di Pasar Bina Usaha 18 Des 2026: https://tribratanews.polresacehbarat.com/polres-aceh-barat-bersama-pemkab-pantau-harga-dan-stok-pangan-pastikan-distribusi-tetap-lancar.xhtml
