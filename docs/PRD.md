# PRD — Tampah · POS Kedai Sayur

**Versi:** 0.27 (draft untuk didiskusikan)
**Tanggal:** 20 Desember 2026
**Status:** Arah produk terkunci 20 Desember 2026 — **mulai dari 1 kedai, dirancang SaaS-ready, dijual sebagai SaaS setelah terbukti dipakai, dengan modul AI Pasar yang hanya bertugas mengambil (fetch) dan mengekstrak data harga pasar harian terkini via API Groq — bukan tanya-jawab/chat. Teknis MVP terkunci: **React+Vite PWA offline-first + Hybrid NestJS + Supabase** (POS Vite SPA + API NestJS + Supabase Postgres/Auth; Next.js nanti khusus landing page/marketing SaaS), dibungkus jadi mobile app Android via Capacitor nanti saat SaaS (tanpa menulis ulang), pembayaran tunai saja (kasbon/piutang pelanggan tetap masuk MVP, pelunasannya tunai), timbangan manual, struk digital ke WhatsApp owner saja, mata uang Rupiah**. Asumsi lain ditandai **[ASUMSI]**, keputusan Bab 15 sudah dijawab

---

## 1. Ringkasan Produk

Aplikasi Point of Sale (POS) untuk kedai/toko sayur yang menangani kekhasan jualan sayur yang tidak ditangani POS retail biasa:

1. **Satuan jual beragam** — kg, ons, gram, ikat, buah, pack — dalam satu transaksi yang sama.
2. **Harga berubah hampir tiap hari** mengikuti harga pasar pagi hari.
3. **Barang cepat rusak** — stok menyusut, layu, busuk; sisa sore sering diobral.
4. **Pembelian dari pasar/petani** dengan harga beli per batch yang berbeda-beda, kadang utang ke supplier.
5. **Pelanggan campur** — pembeli eceran dan pelanggan tetap yang kasbon (harga grosir warung menyusul di V2).

Inti produk: kasir bisa melayani antrean pagi dengan cepat, pemilik tahu persis **stok sisa, margin per komoditas, barang terbuang, dan piutang kasbon** di akhir hari — tanpa rekap manual.

Pembeda produk: **AI Pasar** — sistem mengambil data harga pasar harian terkini dari sumber resmi dan sumber lokal, mengekstraknya menjadi data terstruktur, lalu menampilkannya sebagai acuan di layar Harga Hari Ini beserta **saran harga jual dari rumus deterministik** (harga beli + target margin + acuan pasar) yang tinggal disetujui pemilik. **AI tidak dipakai untuk tanya-jawab/chat**; tugas AI hanya fetching/ekstraksi data. Keputusan harga tetap di tangan pemilik.

## 2. Masalah

| Masalah | Dampak |
|---|---|
| Harga jual dihafal / ditulis di kertas, berubah tiap hari | Kasir salah harga, margin bocor |
| Timbangan manual + hitung kalkulator | Antrean lama, salah hitung berat × harga |
| Stok tidak tercatat per batch dan tanggal masuk | Sayur lama tertimbun, busuk, tidak ketahuan ruginya |
| Kasbon dicatat di buku | Piutang lupa ditagih, tidak tahu totalnya |
| Belanja pasar tidak dicatat rapi | Tidak tahu HPP dan margin sebenarnya per komoditas |
| Tutup kas manual | Selisih uang tidak terlacak sumbernya |

## 3. Tujuan dan Metrik Sukses

**Tujuan MVP:** satu kedai bisa beroperasi penuh (belanja → jual → tutup kas) memakai aplikasi ini selama 14 hari berturut-turut tanpa kembali ke buku/kalkulator.

| Metrik | Target MVP |
|---|---|
| Waktu 1 transaksi eceran (≤10 item) | ≤ 60 detik dari item pertama sampai struk |
| Transaksi tercatat di sistem | ≥ 95% dari transaksi nyata |
| Selisih tutup kas tak terjelaskan | ≤ Rp10.000/hari |
| Stok sistem vs stok fisik (komoditas utama) | Selisih ≤ 5% |
| Pemilik bisa melihat margin & barang terbuang hari ini | Tanpa rekap manual, ≤ 2 ketukan |
| Waktu menentukan harga pagi (semua komoditas utama) | ≤ 10 menit dengan acuan data pasar hasil fetch |
| Saran harga yang diterima/disesuaikan ringan oleh pemilik | ≥ 60% (di bawah itu, saran dianggap belum berguna) |
| Setiap angka harga pasar yang ditampilkan | Selalu ada sumber, wilayah, dan tanggal/jam datanya |

## 4. Pengguna dan Peran

| Peran | Kebutuhan utama | Akses |
|---|---|---|
| **Pemilik** | Laporan, margin, harga, piutang, utang supplier | Semua |
| **Kasir** | Transaksi cepat, timbang, bayar, kasbon | Jual, lihat stok & harga, buka/tutup shift sendiri |
| **Admin gudang / belanja** **[ASUMSI: bisa dirangkap pemilik]** | Catat pembelian, stok masuk, susut/buang | Pembelian, stok, tanpa laporan margin |

Pelanggan **bukan** pengguna aplikasi di MVP (tidak ada aplikasi pelanggan / pemesanan online).

## 5. Asumsi dan Batasan

1. **[TERKUNCI]** MVP dipakai nyata di **1 kedai, 1 outlet, 1–2 kasir** sebagai kedai percontohan. Produk dirancang **SaaS-ready sejak hari pertama**, tetapi fitur SaaS yang terlihat pengguna (daftar mandiri, billing langganan, panel admin tenant) **tidak** dibangun di MVP.
2. **[TERKUNCI]** Prinsip SaaS-ready yang wajib sejak MVP, karena mahal bila ditambal belakangan:
   - Setiap data operasional terikat `tenant_id` (kedai) dan `store_id` (outlet); tidak ada query bisnis tanpa filter tenant.
   - Isolasi antar-tenant ditegakkan di server dan diuji otomatis (pengguna kedai A tidak bisa membaca/mengubah data kedai B, termasuk lewat ID yang ditebak).
   - Pengguna terikat ke tenant; satu orang bisa punya akses ke lebih dari satu kedai di masa depan tanpa akun ganda.
   - Master katalog awal (kategori, satuan, produk umum) berupa *template* yang disalin ke tenant baru, bukan data global yang dipakai bersama — tiap kedai bebas mengubah harga/namanya sendiri.
   - Pengaturan per kedai (pembulatan, batas diskon, umur batch, kop struk) disimpan sebagai konfigurasi tenant, bukan hardcode.
   - Ekspor & backup data per tenant sejak MVP (juga jadi modal kepercayaan saat jualan SaaS).
3. **[TERKUNCI]** Aplikasi **PWA** (installable, responsif HP/tablet/laptop, satu kode) — tidak ada aplikasi native di MVP.
4. **[TERKUNCI]** **Offline-first**: kasir, harga, stok terakhir, dan shift tetap jalan tanpa internet; data tersinkron otomatis saat online. Internet hanya wajib untuk sinkronisasi, fetch data pasar AI, dan kirim struk WhatsApp — ketiganya mengantre, tidak memblokir jualan.
5. **[TERKUNCI]** Pembayaran MVP **tunai saja**, dan **kasbon masuk MVP**: pelanggan tetap boleh bawa barang dulu sebagai piutang, pelunasannya tunai (bisa sebagian). QRIS/transfer/e-wallet masuk V2.
6. **[TERKUNCI]** **Timbangan manual**: kasir menimbang di timbangan kedai lalu input berat ke aplikasi, dibantu tombol cepat (100g, 250g, 500g, 1kg) + input bebas. Integrasi timbangan digital USB/Bluetooth masuk V2.
7. **[TERKUNCI]** **Tidak ada printer struk di MVP.** Struk digital dikirim ke **WhatsApp owner saja** (bukan ke pelanggan) sebagai bukti/monitoring transaksi. Pengiriman mengantre saat offline dan terkirim saat online, tanpa duplikat. Jalur kirim memakai WhatsApp Business API resmi/gateway resmi — bukan otomasi nomor pribadi tidak resmi yang berisiko diblokir; biaya per pesan masuk hitungan biaya operasional/SaaS. **Frekuensi terkunci: rekap tutup shift** (satu pesan ringkasan per shift ke WA owner); per transaksi hanya bila pengaturan diubah pemilik.
8. **[TERKUNCI]** Mata uang **Rupiah (IDR)** saja; uang disimpan integer rupiah, pembulatan total transaksi ke Rp100 terdekat (dapat diatur per kedai).

## 6. Ruang Lingkup

### 6.1 MVP (V1) — wajib ada

1. Master produk & kategori, satuan dan konversi satuan
2. Harga jual harian eceran, riwayat perubahan harga (harga grosir di V2)
3. Kasir: keranjang campuran satuan, input berat manual, diskon, **pembayaran tunai saja**, struk digital ke WA owner
4. **[TERKUNCI]** Pelanggan & kasbon (piutang), pembayaran kasbon tunai sebagian/penuh
5. Pembelian/stok masuk per batch (supplier, qty, harga beli), utang supplier sederhana
6. Stok: sisa real-time, penyesuaian susut/buang/obral, peringatan stok menipis & batch tua
7. Shift kasir: buka kas (modal awal), tutup kas, selisih
8. Laporan harian: omzet, margin kotor, terlaris, barang terbuang, piutang, utang
9. Pengguna & hak akses per peran, log aktivitas penting (ubah harga, void, diskon besar)
10. **PWA offline-first** untuk transaksi, harga, stok, shift + sinkronisasi idempoten
11. Fondasi SaaS-ready yang tidak terlihat pengguna: `tenant_id`/`store_id` di semua data, isolasi antar-tenant, template katalog, konfigurasi per kedai (lihat Bab 5)
12. **AI Pasar — fetching saja** (Bab 7.10): ambil & ekstrak data harga pasar harian terjadwal, tampilkan acuan + perubahan harga, peringatan lonjakan, saran harga rumus deterministik dengan persetujuan pemilik. **Tanpa fitur tanya-jawab/chat AI**

### 6.2 V2 — setelah MVP terbukti dipakai di kedai pertama

**Jalur SaaS (urutan disarankan):**
- Kedai kedua & ketiga di-onboard manual (tanpa daftar mandiri) untuk membuktikan template katalog & konfigurasi per kedai bekerja
- Pendaftaran mandiri + masa coba, panel admin tenant (aktif/nonaktif, reset akses)
- Billing langganan (paket per outlet/kasir, tagihan, pengingat, mode baca-saja saat menunggak — data tidak dihapus)
- Landing page & materi jualan; dukungan pelanggan dasar

**Fitur produk:**

- Multi-outlet, transfer stok antar outlet
- Integrasi timbangan digital & barcode label timbang (PLU)
- QRIS (statis lalu dinamis/payment gateway), transfer, e-wallet
- Printer struk thermal & struk ke pelanggan (WA/cetak), integrasi timbangan digital
- **Mobile app Android via Capacitor [TERKUNCI urutannya: PWA dulu, Capacitor Android nanti]** dari codebase yang sama, diterbitkan ke Play Store saat SaaS dijual; iOS menyusul bila perlu (Bab 12)
- Paket/bundle (paket sop, paket lalapan), promo terjadwal (obral sore otomatis)
- Pemesanan pelanggan tetap/warung via WhatsApp → jadi pesanan di POS
- AI Pasar lanjutan: sumber fetch tambahan (daftar harga supplier via WhatsApp/foto, info pasar induk di media sosial), prediksi arah harga 3–7 hari dari deret waktu yang terkumpul
- Benchmark harga antar-kedai secara anonim & agregat dari tenant SaaS yang opt-in (minimum jumlah kedai agar tidak bisa ditebak sumbernya) — ini yang kelak jadi data pasar lokal paling relevan
- Akuntansi sederhana / ekspor ke spreadsheet & format pajak

### 6.3 Di luar lingkup

- Marketplace / e-commerce publik
- Di MVP: pendaftaran SaaS mandiri, billing langganan, panel admin tenant (masuk V2, Bab 6.2)
- Manajemen karyawan & payroll
- Pengiriman/logistik armada
- Produksi/olahan (dapur) — kedai sayur murni jual bahan

## 7. Kebutuhan Fungsional Detail

### 7.1 Master Produk & Satuan

- Produk: nama, kategori (sayur daun, sayur buah, bumbu, buah, protein pendamping, kering, dll), foto opsional, kode PLU/barcode opsional, status aktif.
- Setiap produk punya **satuan dasar stok** (gram, pcs, atau ikat) dan **satuan jual** yang boleh lebih dari satu.
  - Contoh: Cabai rawit — stok dalam gram; dijual per kg (Rp60.000), per ons (Rp6.500), per 250g.
  - Contoh: Kangkung — stok dalam ikat; dijual per ikat.
  - Contoh: Telur — stok pcs; dijual per pcs dan per tray (30 pcs).
- Konversi satuan jual → satuan dasar harus eksplisit per produk (1 ons = 100g, 1 ikat = 1 ikat dasar, dst).
- Produk bisa ditandai **timbang** (qty berupa berat desimal) atau **hitung** (qty bulat).

**Kriteria terima:** kasir dapat menjual cabai 250g, kangkung 2 ikat, dan telur 10 pcs dalam satu transaksi; stok ketiganya berkurang dalam satuan dasar yang benar.

### 7.2 Harga

- Harga jual per satuan jual: **eceran** di MVP; tingkat **grosir** (ambang qty/tipe pelanggan) masuk V2, kolom datanya disiapkan sejak awal.
- Layar **"Harga Hari Ini"**: daftar produk dengan harga kemarin vs hari ini, ubah massal pagi hari sebelum buka; perubahan tercatat (siapa, kapan, dari berapa ke berapa).
- Harga pada transaksi yang sudah terjadi **tidak berubah** walau harga master diubah (snapshot harga per item transaksi).
- Obral/manual override harga di kasir hanya untuk peran tertentu dan wajib alasan; tercatat di log.

**Kriteria terima:** mengubah harga cabai jam 10.00 tidak mengubah struk transaksi jam 08.00; laporan margin memakai harga snapshot.

### 7.3 Kasir (layar utama)

- Pencarian produk: ketik nama, kategori, tombol produk favorit/terlaris, scan barcode bila ada.
- Tambah item timbang: pilih produk → input berat (tombol cepat 100g/250g/500g/1kg + input bebas) → subtotal otomatis = berat × harga per satuan dasar, dibulatkan sesuai aturan.
- Keranjang: ubah qty/berat, hapus item, catatan per item ("yang muda"), diskon per item dan per transaksi (persen/nominal, batas per peran).
- Tahan transaksi (hold) untuk pelanggan yang masih memilih, lanjutkan nanti.
- Pembayaran: **tunai saja** — input uang diterima (tombol nominal cepat Rp5rb/10rb/20rb/50rb/100rb + uang pas), kembalian terhitung otomatis. Tidak ada QRIS/transfer/pembayaran campuran di MVP.
- Struk: **digital ke WhatsApp owner saja**, tanpa printer dan tanpa kirim ke pelanggan. Isi: nama kedai, nomor struk, tanggal/jam, kasir, item + berat/qty + harga, total, uang diterima, kembalian. Nomor struk urut per hari per kasir/perangkat.
- Antrean struk WA: transaksi offline tetap selesai; struk masuk antrean lokal, terkirim otomatis saat online dengan status (menunggu/terkirim/gagal + coba lagi), dan kunci idempotensi agar tidak terkirim dobel. Nomor WA owner diatur di Pengaturan per kedai.
- Void/batal transaksi: hanya pemilik atau dengan PIN pemilik; stok kembali; tercatat.
- Retur/tukar barang sederhana di hari yang sama (stok kembali bila layak jual, atau masuk buang bila tidak).

**Kriteria terima:** transaksi campuran satuan + bayar tunai selesai tanpa kalkulator eksternal; saat offline transaksi tetap tersimpan lokal, tersinkron tanpa duplikat saat online, dan struk WA owner terkirim tepat satu kali setelah online.

### 7.4 Pelanggan & Kasbon **[TERKUNCI masuk MVP]**

- Pelanggan: nama, nomor WA, batas kasbon (limit) opsional, catatan (tipe grosir/warung menyusul bersama harga grosir di V2).
- Setiap kasbon tercatat sebagai piutang dengan tanggal dan struk asal; pembayaran kasbon bisa sebagian; riwayat per pelanggan.
- Peringatan saat kasbon melebihi limit atau umur piutang > X hari (dapat diatur, default 7 hari).
- Ringkasan piutang: total, per pelanggan, yang jatuh tempo.
- Transaksi kasbon mengurangi stok seperti penjualan biasa tetapi **tidak menambah kas shift**; uang baru masuk kas saat piutang dilunasi. Laporan memisahkan omzet, kas diterima, dan piutang baru/terbayar agar tutup shift tidak selisih semu.
- Tombol ingatkan via WhatsApp (membuka WA dengan teks siap kirim; pengiriman otomatis masuk V2).

### 7.5 Pembelian & Stok Masuk

- Catat pembelian: tanggal, supplier (pasar induk/petani/distributor), item, qty dalam satuan beli (karung/kg/ikat), konversi ke satuan dasar, harga beli total → harga beli per satuan dasar terhitung.
- Setiap pembelian membentuk **batch stok** dengan tanggal masuk; penjualan mengurangi batch tertua dulu (FIFO).
- Pembelian bisa **lunas atau utang**; utang supplier tercatat, pembayaran utang tercatat, ringkasan utang per supplier.
- Biaya tambahan belanja (transport, kuli) bisa dicatat sebagai biaya operasional hari itu (tidak dibebankan ke HPP per item di MVP).

### 7.6 Stok, Susut, dan Obral

- Stok sisa real-time per produk dalam satuan dasar + tampilan ramah (mis. 12,5 kg).
- Penyesuaian stok dengan alasan wajib: **susut/layu, busuk/buang, rusak, hilang, koreksi hitung**. Nilai kerugian terhitung dari harga beli batch terkait.
- Peringatan: stok di bawah minimum; batch berumur > batas per kategori (mis. sayur daun > 1 hari, cabai > 3 hari).
- Stok opname cepat: input hasil hitung fisik per produk, selisih otomatis jadi penyesuaian "koreksi hitung".
- Stok boleh minus? **[KEPUTUSAN]** Rekomendasi: boleh minus dengan peringatan (jualan tidak boleh terhenti karena stok belum diinput), tapi selisihnya muncul di laporan akhir hari.

### 7.7 Shift & Kas

- Buka shift: kasir login, input modal kas awal.
- Selama shift: semua transaksi tunai tercatat ke shift tersebut; kas keluar/masuk manual (mis. bayar parkir, ambil uang pemilik) wajib catatan.
- Tutup shift: input uang fisik, sistem menghitung seharusnya (modal + tunai masuk − kas keluar), selisih tampil.
- Satu kasir satu shift aktif; pemilik melihat semua shift.

### 7.8 Laporan

Harian (dan rentang tanggal), dapat diekspor CSV:

1. Omzet & jumlah transaksi tunai, per kasir/shift
2. Margin kotor per produk/kategori (harga jual snapshot − HPP FIFO batch)
3. Produk terlaris (qty & nilai), produk tidak laku
4. Barang terbuang/susut (qty & nilai kerugian)
5. Piutang kasbon & utang supplier (total + umur)
6. Stok sisa & nilai persediaan (berdasar harga beli batch tersisa)
7. Diskon, void, override harga (untuk kontrol kebocoran)

### 7.9 Pengguna & Keamanan

- Login per pengguna (PIN cepat untuk kasir di perangkat bersama, kata sandi untuk pemilik).
- Matriks hak akses per peran sesuai Bab 4; aksi sensitif (void, ubah harga, diskon > batas, hapus data) butuh peran pemilik/PIN pemilik.
- Log aktivitas: siapa mengubah apa dan kapan untuk harga, stok, void, kasbon.
- Backup data otomatis harian; ekspor data milik pemilik kapan saja.
- **Isolasi tenant:** setiap permintaan ke server membawa konteks tenant dari sesi login (bukan dari input pengguna); akses lintas tenant ditolak dan dicatat. Uji isolasi otomatis wajib lulus sebelum kedai kedua masuk.

### 7.10 AI Pasar — fetching & ekstraksi data harga harian (bukan tanya-jawab)

**Batasan tegas [TERKUNCI]:** AI hanya dipakai untuk **mengambil (fetch) dan mengekstrak data harga pasar harian terkini** menjadi data terstruktur. Tidak ada fitur tanya-jawab/chat AI, tidak ada briefing naratif karangan model. Yang ditampilkan ke pemilik adalah data harga + sumbernya, dan saran harga dihitung **rumus deterministik** yang bisa diaudit.

**Definisi jujur "realtime":** harga sayur di pasar Indonesia tidak bergerak per detik seperti saham. Sumber resmi memperbarui data **harian, sebagian berlanjut sepanjang hari**. Sistem mengambil data terbaru yang tersedia secara terjadwal (mis. pagi sebelum buka, siang, sore), selalu menampilkan **sumber + wilayah + tanggal/jam data**, dan memperingatkan bila data sudah basi. Klaim ke pengguna: "harga pasar harian terkini".

**Sumber data (berlapis, dari paling resmi):**

| Lapis | Sumber | Isi | Cara ambil |
|---|---|---|---|
| 1 | PIHPS Bank Indonesia | Harga eceran/grosir/produsen komoditas pangan strategis per provinsi/kab-kota | Konektor terjadwal; parser bila terstruktur |
| 2 | Panel Harga Pangan Bapanas | ±27 komoditas strategis, rata-rata eceran per daerah | Konektor terjadwal |
| 3 | SP2KP Kemendag | ±16 bahan pokok, laporan harian enumerator 514 kab/kota | Konektor terjadwal |
| 4 | Info harga pemda / pasar induk setempat | Sayur daun & komoditas lokal (kangkung, bayam, tomat, wortel, dll) | Sering tidak terstruktur → **ekstraksi AI** |
| 5 | Harga beli kedai sendiri (dari Bab 7.5) | Harga nyata yang dibayar ke supplier/pasar | Data internal, tanpa AI |
| 6 (V2 SaaS) | Agregat anonim antar-tenant opt-in | Harga jual/beli kedai sejenis di wilayah sama | Agregasi backend |

Fakta lapangan: angka antar-sumber resmi **sering berbeda** (pasar sampelnya beda), harga rata-rata nasional **bukan** harga pasar setempat, dan komoditas strategis resmi **tidak mencakup semua sayur** (kangkung/bayam/sawi tidak ada). Sistem menampilkan kisaran + sumber, bukan satu angka sok pasti. Ketersediaan API resmi & syarat penggunaan tiap sumber **wajib diverifikasi di Fase 0**; gunakan jalur yang diizinkan pemilik data.

**Pipeline fetching (backend terjadwal, tanpa agent runtime):**

1. **Scheduler backend** (cron internal) menjalankan fetch pagi/siang/sore. Untuk tugas terjadwal sesempit ini, **agent runtime seperti PicoClaw tidak diperlukan** — tidak ada percakapan, tidak ada keputusan otonom.
2. **Sumber terstruktur** (API/tabel rapi) di-parse deterministik **tanpa LLM sama sekali** — paling murah dan paling bisa dipercaya.
3. **Sumber tidak terstruktur** (halaman web pemda/pasar, daftar harga supplier, teks pengumuman) diekstrak LLM menjadi JSON dengan skema ketat: komoditas, harga, satuan, wilayah, level harga, tanggal. Di sinilah AI bekerja, dan hanya di sini.
4. **Validasi hasil ekstraksi (wajib, programatik):** skema JSON valid, harga dalam rentang wajar per komoditas, satuan dikenal, tanggal tidak basi/aneh, lonjakan ekstrem dibanding data kemarin masuk **antrean tinjauan manusia**, bukan langsung dipakai. Konten hasil fetch diperlakukan sebagai data, bukan instruksi (anti prompt-injection).
5. **Normalisasi & simpan:** pemetaan nama komoditas sumber → produk kedai, satuan → satuan dasar, simpan deret waktu `market_prices` dengan sumber, wilayah, tanggal harga, jam ambil, dan cuplikan bukti asal (URL/teks sumber).
6. **Tampil sebagai acuan:** layar Harga Hari Ini menampilkan harga kemarin, harga beli terakhir, acuan pasar per sumber + tanggalnya, perubahan %, dan saran harga dari rumus (harga beli batch terakhir + target margin kategori, disesuaikan acuan pasar & umur stok). Pemilik menerima/mengubah/menolak; sistem tidak mengubah harga sendiri.
7. **Gagal fetch:** coba lagi terjadwal, tampilkan data terakhir + label basi, beri tahu pemilik/admin, dan sediakan input harga acuan manual sebagai cadangan. POS/kasir tidak pernah terpengaruh.

**Mesin ekstraksi AI [TERKUNCI: API Groq], arsitektur tetap tidak terikat:**

Karena tugasnya hanya ekstraksi batch beberapa kali sehari, kebutuhannya kecil (perkiraan <20 request/hari untuk kedai pertama) dan latensi longgar. Pilihan yang setara secara arsitektur (endpoint kompatibel OpenAI, bisa diganti konfigurasi):

- **API Groq [TERKUNCI]** — mulai free tier, naik plan berbayar saat SaaS; model besar (20–120B) mendukung tool/JSON, sangat cepat; limit free per Desember 2026 sekitar 100 request & 200rb token/hari per organisasi, jauh di atas kebutuhan fetching 1 kedai. Data yang dikirim hanya konten publik sumber harga, bukan data transaksi kedai. Risiko: limit/model free bisa berubah; untuk SaaS naik plan berbayar yang murah.
- **Model lokal di laptop yang ada** (Ollama, kelas ±4B — spek terukur: i5-1035G1, RAM 16 GB, MX330 2 GB) — data tidak keluar, tanpa ketergantungan vendor, cukup untuk ekstraksi batch; laptop harus menyala saat jadwal fetch.
- **Tanpa LLM** — hanya parser sumber terstruktur; paling sederhana, tapi sumber lokal tidak terstruktur (sayur daun) tidak terjangkau.

**Kriteria terima:**

- Setiap angka harga pasar yang tampil bisa ditelusuri ke sumber, wilayah, tanggal/jam ambil, dan bukti asalnya.
- Hasil ekstraksi AI yang tidak lolos validasi tidak pernah tampil sebagai acuan; masuk antrean tinjauan.
- Fetch gagal total tetap menampilkan data terakhir berlabel basi; kasir jalan normal.
- Tidak ada data transaksi/stok kedai yang dikirim ke layanan AI mana pun untuk tugas fetching ini.

> **Hasil verifikasi Fase 0 (20 Desember 2026, Meulaboh):** PIHPS punya titik pantau Kota Meulaboh dan mutakhir (data 18 Des 2026 saat dicek), Panel Bapanas menyediakan angka Aceh yang diperbarui intraday, SP2KP mencakup 514 kab/kota termasuk Aceh Barat dengan unduhan data terbuka; tetapi tidak ada API resmi publik yang ditemukan dan tidak ada sumber resmi harian untuk sayur daun/tomat/kentang. Sumber lokal Pasar Bina Usaha hanya berupa pemantauan pemda berkala + berita tidak teratur. Kesimpulan: harga beli sendiri adalah acuan utama, acuan resmi pembanding komoditas strategis, berita lokal pelengkap ekstraksi Groq. Detail: `Verifikasi-Sumber-Harga-Meulaboh-Fase0-20Des2026.md`.

## 8. Alur Utama

**Pagi (sebelum buka):** sistem sudah mengambil data pasar harian terbaru → pemilik lihat acuan & perubahan harga di "Harga Hari Ini" → catat belanja pasar → stok & batch masuk → setujui/sesuaikan saran harga → kasir buka shift dengan modal kas.

**Siang (jualan):** pelanggan datang → kasir timbang manual & input berat/item → bayar tunai & kembalian → struk mengantre ke WA owner → stok berkurang FIFO otomatis.

**Sore (obral & beres-beres):** tandai barang layu → obral harga manual atau catat buang → opname cepat komoditas utama.

**Malam (tutup):** kasir tutup shift & hitung uang tunai → pemilik lihat laporan hari ini: omzet, margin, terbuang, selisih kas, piutang kasbon baru & yang terbayar hari ini.

## 9. Model Data (inti)

| Entitas | Field kunci |
|---|---|
| `tenants` | id, nama kedai, status, konfigurasi (pembulatan, batas diskon, kop struk), dibuat_pada |
| `stores` | id, tenant_id, nama outlet, alamat |
| `products` | id, nama, kategori_id, satuan_dasar (gram/pcs/ikat), tipe (timbang/hitung), stok_minimum, aktif |
| `product_units` | product_id, nama_satuan (kg/ons/ikat/tray), konversi_ke_dasar, harga_eceran, harga_grosir, ambang_grosir |
| `price_history` | product_unit_id, harga_lama, harga_baru, diubah_oleh, waktu |
| `stock_batches` | id, product_id, supplier_id, tanggal_masuk, qty_awal, qty_sisa, harga_beli_per_dasar |
| `stock_adjustments` | product_id, batch_id, qty, alasan, nilai_kerugian, oleh, waktu |
| `suppliers` | id, nama, kontak, catatan |
| `purchases` + `purchase_items` | supplier_id, tanggal, total, status bayar, item: product, qty beli, konversi, harga |
| `customers` | id, nama, wa, tipe, limit_kasbon |
| `transactions` + `transaction_items` | nomor struk, kasir, shift_id, pelanggan_id (opsional), waktu, total, diskon, status (selesai/void); item: product, satuan jual, qty, harga_snapshot, batch yang terpakai, HPP |
| `payments` | transaction_id, metode (MVP: tunai), nominal, uang_diterima, kembalian |
| `receipt_deliveries` | transaction_id, tujuan (WA owner), status antre/terkirim/gagal, percobaan, terkirim_pada, kunci idempotensi |
| `receivables` (kasbon) | pelanggan_id, transaction_id, nominal, terbayar, tanggal |
| `payables` (utang supplier) | supplier_id, purchase_id, nominal, terbayar, tanggal |
| `shifts` | kasir_id, buka, tutup, modal_awal, uang_fisik, selisih |
| `users` + `tenant_users` | id, nama, pin/kata sandi (ter-hash); keanggotaan: tenant_id, peran per kedai |
| `activity_logs` | pengguna, aksi, entitas, detail, waktu |
| `market_sources` | id, nama sumber, jenis, wilayah cakupan, jadwal ambil, status terakhir |
| `market_commodity_map` | komoditas sumber → product_id per tenant, satuan, level harga |
| `market_prices` | sumber_id, komoditas, wilayah, level harga, harga, tanggal_harga, diambil_pada |
| `ai_recommendations` | tenant_id, jenis (harga/belanja/peringatan), product_id, usulan, alasan, data_pendukung (sumber & angka), status (diterima/diubah/ditolak), waktu |

Semua entitas operasional di bawah membawa `tenant_id` dan `store_id` (dihilangkan dari tabel demi ringkas). Catatan desain: qty stok dan berat disimpan sebagai bilangan desimal presisi tetap (mis. gram sebagai integer) untuk menghindari selisih floating point; uang disimpan sebagai integer rupiah.

## 10. Layar yang Dibutuhkan (MVP)

1. Login / PIN
2. **Kasir** (grid produk + keranjang + pembayaran)
3. Harga Hari Ini
4. Produk & satuan
5. Stok & penyesuaian (susut/buang/opname)
6. Pembelian & supplier (+ utang)
7. Pelanggan & kasbon
8. Shift (buka/tutup)
9. Laporan (harian + ekspor)
10. **Data Pasar** (acuan harga per sumber + tanggal, perubahan harga, grafik komoditas, status fetch terakhir, antrean tinjauan ekstraksi)
11. Pengaturan (pembulatan, batas diskon, umur batch, pengguna, wilayah acuan pasar, target margin)

### 10.1 Konsep visual & design system **[TERKUNCI: Pasar Segar Modern + Bento]**

Karakter: **segar, hangat, dan cepat** — terasa seperti pasar pagi yang rapi, bukan dashboard korporat. Prioritas desain berurutan: kecepatan sentuh kasir, keterbacaan angka, lalu identitas brand.

**Tipografi**

- **Aplikasi POS: Plus Jakarta Sans** (satu keluarga untuk semua layar) — font Indonesia (Tokotype), lisensi OFL bebas komersial, weight 400/500/600/700/800, mendukung angka tabular. Semua harga, berat, stok, dan total memakai `font-variant-numeric: tabular-nums` agar digit sejajar dan tidak bergeser saat berubah.
- **Landing page SaaS (Next.js, nanti):** judul display boleh memakai **Fraunces** (serif hangat berkarakter pasar) dipasangkan Plus Jakarta Sans untuk isi/tombol. Fraunces tidak dipakai di layar kasir.
- Font di-self-host (Fontsource) agar PWA tetap tampil benar saat offline; tidak bergantung Google Fonts CDN.
- Skala: total belanja 28–32px ExtraBold; judul layar 20–24px Bold; nama produk 14–16px SemiBold; isi/label 13–14px; keterangan 12px. Tidak ada teks fungsional di bawah 12px.

**Palet warna (token)**

| Token | Nilai | Pakai untuk |
|---|---|---|
| `bg` | `#FAF7F0` krem hangat | latar aplikasi |
| `surface` | `#FFFFFF` | kartu produk, panel |
| `ink` | `#1C2A1E` hijau-hitam | teks utama |
| `muted` | `#5B6B5D` | teks sekunder |
| `primary` | `#14532D` hijau daun tua | header, keranjang, tombol utama, kategori aktif |
| `primary-soft` | `#DCFCE7` | badge online, latar sukses lembut |
| `accent-cash` | `#A3E635` lime | tombol **Tunai** |
| `accent-kasbon` | `#F59E0B` amber kunyit | tombol **Kasbon**, peringatan piutang |
| `danger` | `#DC2626` merah cabai | susut, selisih kas, error, hapus |
| `border` | `#E7DFCE` | garis kartu/pemisah |

Aturan warna: hijau = aksi utama/segar; lime hanya untuk tunai; amber hanya untuk kasbon/perhatian; merah hanya untuk bahaya — warna tidak dipakai dekoratif agar kasir membaca status dari warna secara konsisten. Kontras teks terhadap latar minimal 4.5:1, terbaca di tempat terang.

**Bentuk & ruang**

- Sudut membulat: kartu 14–18px, tombol 12px, chip pill penuh.
- Target sentuh minimal 48×48px; tombol pembayaran lebih besar dan berjarak agar tidak salah pencet.
- Bayangan sangat tipis; pemisah utama memakai border krem dan perbedaan latar.
- Ikon Lucide garis 2px; emoji/ikon komoditas di kartu produk sebagai penanda visual cepat [TERKUNCI], bukan ikon fungsi.

**Tata letak kasir**

- Tablet/laptop: dua kolom — grid produk + pencarian + chip kategori di kiri, keranjang hijau tua selalu terlihat di kanan dengan total terbesar di layar.
- HP: satu kolom produk, keranjang menjadi bar bawah tetap (total + tombol buka), pembayaran layar penuh.
- Chip berat cepat 100g/250g/500g/1kg + input bebas muncul saat produk timbang dipilih; produk ikat/pcs memakai stepper jumlah.
- Status online/offline + jumlah antrean sinkronisasi selalu terlihat di header; offline berubah amber dengan teks jelas, bukan hanya ikon.
- Tidak ada interaksi yang bergantung hover; semua aksi utama satu ketuk dari layar kasir.


**Bento design [TERKUNCI]**

Seluruh frontend memakai bahasa **bento**: modul-modul kartu membulat (radius 18px) dengan celah konsisten 10–12px di atas latar krem, ukuran tile mengikuti kepentingan informasi — bukan semua kartu sama besar.

- **Beranda pemilik, Harga Hari Ini, Data Pasar, Laporan, dan landing page:** bento penuh. Tile hero 2×2 untuk angka terpenting (omzet/margin), tile lebar 2×1 untuk daftar/grafik, tile 1×1 untuk indikator tunggal (kas shift, kasbon, susut, stok menipis, status fetch). Warna tile mengikuti bahasa status: hijau tua hero, lime tunai/positif, amber kasbon/perhatian, merah muda bahaya; sisanya putih.
- **Layar kasir:** bento fungsional — zona pencarian/kategori, grid produk, panel berat, dan keranjang adalah tile-tile bento yang rapi, tetapi **kartu produk di dalam grid tetap seragam ukuran dan urutannya** agar kasir hafal posisi dan tidak salah ketuk. Variasi ukuran bento tidak dipakai untuk membedakan produk.
- Setiap tile punya satu tugas dan satu angka/judul dominan; tile yang bisa diketuk menuju detailnya. Tidak ada tile dekoratif kosong.
- Grid bento responsif: 4 kolom tablet/laptop, 2 kolom HP; tile hero tetap 2 kolom, urutan tile mengikuti prioritas (uang → perhatian → informasi).
- Implementasi CSS grid dengan span token (`tile-1x1`, `tile-2x1`, `tile-2x2`) di design system agar konsisten antar-layar dan mudah dipakai ulang di landing Next.js.

**Komponen & implementasi frontend**

- Tailwind CSS dengan token warna/font di atas sebagai design tokens; komponen dasar Radix/shadcn yang distyling ulang mengikuti token (bukan tampilan bawaan).
- Keadaan wajib setiap layar data: memuat (skeleton), kosong (ajakan aksi), error (coba lagi), offline (data terakhir + label waktu), dan basi untuk data pasar.
- Mode gelap bukan prioritas MVP kasir (pemakaian siang/tempat terang); token disiapkan agar bisa ditambah untuk dashboard pemilik nanti.


### 10.2 Layout layar kasir **[TERKUNCI]**

Layar kasir adalah layar utama; kasir hampir tidak pernah meninggalkannya. Lima zona:

1. **Header tipis:** nama kedai, shift + nama kasir + jam buka, status online/offline + jumlah antrean sinkronisasi, ikon navigasi kecil ke layar lain.
2. **Pencarian + kategori:** pencarian selalu di atas grid; chip kategori dengan **"Sering dibeli"** sebagai default (produk terlaris kedai itu), lalu kategori komoditas. Target: produk apa pun ketemu dalam 1–2 ketukan tanpa mengetik.
3. **Grid produk:** kartu berisi **emoji/ikon komoditas [TERKUNCI]** (bukan foto — ringan, konsisten, tanpa beban unggah/penyimpanan; foto boleh ditambah pemilik di V2), nama, harga hari ini per satuan, dan badge hanya bila penting (harga naik/turun tajam hari ini, stok tipis). Produk habis tampil redup dan tidak bisa dipilih tetapi tetap terlihat. Urutan kartu stabil antarhari agar kasir hafal posisi; hanya tab "Sering dibeli" yang dinamis.
4. **Panel jumlah/berat:** muncul saat produk dipilih. Produk timbang: chip 100g/250g/500g/1kg + input bebas (timbangan manual), hitungan harga tampil langsung, satu ketuk masuk keranjang. Produk ikat/butir/pcs: chip jumlah 1/2/3/5/10 + stepper.
5. **Keranjang:** panel hijau tua selalu terlihat di kanan pada tablet/laptop; baris item berisi nama, rincian hitungan (mis. "250 g × Rp48.000/kg"), subtotal; ketuk baris untuk ubah/hapus. Ada **parkir transaksi** untuk pelanggan yang kembali lagi. Total bayar adalah angka terbesar di layar; tombol **Tunai** (lime, lebih besar) dan **Kasbon** (amber).

Alur pembayaran:

- **Tunai:** panel nominal cepat (uang pas, Rp10rb/20rb/50rb/100rb, input bebas) → kembalian tampil besar → selesai, keranjang kosong siap transaksi berikut.
- **Kasbon:** cari/pilih pelanggan → tampil piutang berjalan + sisa limit → konfirmasi amber → selesai tanpa uang masuk kas shift.

Responsif & input:

- HP: grid 2 kolom, keranjang menjadi bar bawah tetap (total + tombol bayar), panel berat menjadi bottom sheet, pembayaran layar penuh.
- Tablet potret: grid + keranjang kanan lebih ramping; tablet lanskap/laptop: grid 3–4 kolom + keranjang kanan penuh.
- Shortcut keyboard di laptop: `/` fokus pencarian, angka memilih chip berat/jumlah, `Enter` pembayaran tunai.
- Semua aksi utama satu ketuk, tanpa hover, target sentuh ≥48px.


### 10.3 Layar Harga Hari Ini (bento) **[TERKUNCI]**

Ritual pagi pemilik, target selesai < 10 menit. Harga tidak pernah berubah sebelum pemilik menerapkannya.

- **Baris atas bento:** tile hero 2×1 ringkasan keputusan (berapa komoditas naik/turun/tetap), tile status fetch terakhir (jam + sumber segar/basi), tile target margin. Tombol **Terapkan harga** selalu terlihat.
- **Setujui semua saran sekali ketuk [TERKUNCI]:** satu tombol menerapkan seluruh saran yang belum diubah manual. Komoditas yang sudah diputuskan manual/tetap kemarin tidak ditimpa. Setelah diterapkan tersedia **urungkan** dalam jendela singkat dan riwayat perubahan (siapa, kapan, harga lama → baru, dasar acuan) untuk audit.
- **Tile per komoditas** (lebar 2 kolom, urut paling perlu keputusan): emoji + nama + satuan, badge perubahan pasar, tiga acuan berdampingan (**kemarin, beli terakhir, acuan pasar**), saran harga besar, aksi **Pakai saran / Tetap kemarin / Ubah manual** (stepper ±Rp500/1.000 + input bebas).
- Komoditas tanpa perubahan dan stok aman dilipat ("N komoditas tetap — lihat semua").
- Sayur tanpa acuan resmi ditandai "tanpa acuan resmi"; saran hanya dari harga beli + margin. Acuan basi berlabel waktu aslinya.
- Ketuk tile membuka detail: acuan per sumber + jam ambil, grafik 14 hari, stok & umur batch, harga grosir bila ada (V2).
- Harga baru langsung berlaku di kasir setelah diterapkan; transaksi lama tidak berubah. Fetch gagal total: layar tetap bisa dipakai manual dengan data terakhir berlabel basi.


### 10.4 Brand **[TERKUNCI: Tampah]**

- **Nama produk: Tampah** — nampan anyaman tempat sayur digelar di pasar; hangat, lokal, dua suku kata, mudah diucapkan/dieja pemilik kedai, dan tidak terkunci kata "sayur" sehingga bisa tumbuh ke lapak pangan lain saat SaaS.
- **Tagline kerja:** "Harga pagi, kasir rapi."
- **Logo:** tile hijau daun tua `#14532D` membulat (selaras bento) berisi tampah lime `#A3E635` dengan dua daun putih dan amber kunyit `#F59E0B`; wordmark "Tampah." Plus Jakarta Sans ExtraBold dengan titik hijau. Aset awal: `tampah-brand/tampah-icon.svg` dan `tampah-brand/tampah-logo.svg` (ikon aplikasi/PWA diturunkan dari ikon ini).
- Nama kedai pengguna tetap tampil sebagai identitas utama di kasir/struk; Tampah adalah merek produk/SaaS-nya.
- Sebelum penjualan SaaS: wajib cek ketersediaan merek (PDKI), domain, dan nama Play Store/App Store; pencarian web awal tidak menemukan POS bernama persis Tampah, tetapi itu bukan jaminan ketersediaan.


## 11. Kebutuhan Non-Fungsional

- **Kecepatan:** layar kasir responsif di HP/tablet kelas menengah; tambah item < 1 detik terasa.
- **Offline-first (PWA):** aplikasi ter-install, shell & data inti (produk, harga hari ini, stok terakhir, shift aktif, login PIN kasir yang sudah pernah masuk) tersimpan lokal persisten (mis. IndexedDB + service worker). Transaksi, penyesuaian stok, dan antrean struk WA tersimpan lokal lalu tersinkron idempoten saat online (tidak ada transaksi/struk ganda). Konflik stok antar-perangkat diselesaikan urutan waktu + laporan selisih, bukan memblokir kasir. Indikator status online/offline & jumlah antrean selalu terlihat kasir.
- **Keandalan:** data transaksi tidak boleh hilang karena aplikasi tertutup/browser refresh (penyimpanan lokal persisten).
- **Keamanan:** kata sandi/PIN ter-hash, sesi kasir terkunci otomatis setelah idle, hak akses ditegakkan di server (bukan hanya disembunyikan di UI).
- **Bahasa:** Bahasa Indonesia penuh, istilah pasar yang familiar ("kasbon", "obral", "susut").
- **Aksesibilitas kasir:** tombol besar, kontras tinggi, bisa dioperasikan satu tangan.
- **Fetching yang bisa diaudit:** setiap data harga pasar menyimpan sumber, waktu ambil, dan bukti asal; ekstraksi AI divalidasi programatik dan yang meragukan masuk tinjauan manusia. Fitur inti POS tidak bergantung pada AI — fetch gagal, kasir tetap jalan dengan data terakhir.
- **Privasi data kedai:** tugas AI hanya mengekstrak konten publik sumber harga; data transaksi/stok tenant tidak dikirim ke layanan AI, tidak dipakai melatih model, dan tidak dibagikan ke tenant lain; benchmark antar-kedai (V2) hanya agregat anonim dengan opt-in.

## 12. Teknologi **[TERKUNCI: Hybrid NestJS + Supabase]**

- **Frontend POS: React + TypeScript + Vite, PWA offline-first [TERKUNCI]** (satu kode HP/tablet/laptop, SPA statis Capacitor-ready): service worker (vite-plugin-pwa/Workbox) + Dexie/IndexedDB + antrean outbox sinkronisasi ke API NestJS; struk WA owner dikirim worker NestJS lewat WhatsApp Business API resmi/gateway resmi setelah transaksi tersinkron.
- **Next.js khusus landing page/marketing SaaS [TERKUNCI]** saat tahap penjualan: situs publik terpisah dari aplikasi POS, memakai SSR/SSG dan SEO Next.js; tidak dipakai untuk kasir agar offline-first dan pembungkusan Capacitor tetap mulus.
- **Backend: NestJS (TypeScript) + Supabase** — NestJS adalah API bisnis utama per modul (kasir/sinkronisasi, stok FIFO, kasbon, shift, laporan, fetch AI Pasar, antrean struk WA) dengan scheduler + antrean pg-boss (di Postgres, tanpa Redis) untuk job terjadwal & retry. Supabase dipakai untuk PostgreSQL data transaksional/laporan, Supabase Auth login pemilik, dan Storage/Realtime bila perlu; Edge Functions bukan backend utama. PIN kasir diverifikasi lokal setelah login pertama agar kasir tetap jalan offline; sesi pemilik/kasir terikat `tenant_id`/`store_id`.
- **Sinkronisasi offline tetap buatan sendiri:** outbox di perangkat dengan idempotency key per operasi, dikirim berurutan ke endpoint sinkronisasi NestJS yang memvalidasi tenant, shift, stok, dan kasbon dalam transaksi database. Realtime Supabase boleh dipakai untuk penyegaran layar online, tetapi bukan sumber kebenaran sinkronisasi.
- **Keamanan hybrid wajib:** NestJS memverifikasi JWT Supabase Auth dan menegakkan `tenant_id`/`store_id` dari keanggotaan tenant di database (bukan dari kiriman klien) di setiap query; RLS aktif di semua tabel sebagai pertahanan lapis kedua untuk akses langsung, dengan kebijakan per tenant yang diuji; kredensial database & service-role key hanya di server NestJS, tidak pernah di PWA; secret Groq/WA disimpan sebagai environment secret server; klaim peran/tenant tidak boleh berasal dari metadata yang bisa diubah pengguna.
- **Fetching AI Pasar tanpa agent runtime:** scheduler + konektor backend; parser deterministik untuk sumber terstruktur, LLM hanya mengekstrak sumber tidak terstruktur ke JSON berskema ketat dengan validasi programatik. Mesin ekstraksi terkunci **API Groq** (free tier dulu, berbayar saat SaaS), dipanggil worker NestJS; endpoint kompatibel OpenAI agar tetap dapat diganti bila perlu.
- **Multi-tenancy model shared database, shared schema** dengan `tenant_id` di setiap baris + penegakan tenant di NestJS dan Row Level Security PostgreSQL sebagai lapis kedua. Ini model termurah untuk mulai dan cukup sampai ratusan kedai; database terpisah per tenant belum perlu. Skema & kebijakan ditulis sebagai migrasi SQL di repo (bukan klik dashboard saja) agar bisa direproduksi dan dipindah keluar Supabase bila perlu.
- **Hosting:** frontend statis di Cloudflare Pages/Vercel (atau sejenis), NestJS sebagai container Docker di VPS kecil/Railway/Render, database/auth di Supabase region terdekat Indonesia (pilih saat pembuatan proyek; samakan wilayah server NestJS sedekat mungkin dengan database). Bila ekstraksi memakai model lokal, laptop yang ada (i5-1035G1, RAM 16 GB, MX330 2 GB, Ollama terpasang) cukup untuk model ±4B batch beberapa kali sehari.
- **Biaya & batas Supabase (dicek Desember 2026):** Free $0 dengan database 500 MB/proyek, 500 ribu Edge Function invocation/bulan, tetapi proyek di-pause setelah ±1 minggu tidak aktif dan **tanpa backup otomatis**. Free layak untuk pengembangan/uji; sebelum kedai sungguhan bergantung padanya, anggarkan **Pro mulai $25/bulan** (tanpa pause, disk 8 GB, backup) atau buktikan backup `pg_dump` eksternal terjadwal + uji pulih. Ekspor/backup per tenant tetap wajib dapat dipulihkan terpisah.
- **Jalan keluar vendor:** data inti tetap PostgreSQL standar dan migrasi SQL ada di repo; hindari ketergantungan fitur proprietari yang tidak perlu agar backend bisa dipindah ke Postgres + server sendiri (Paket A) bila biaya/skala menuntut.
- Alternatif bila ternyata hanya dipakai di 1 perangkat tanpa internet sama sekali: aplikasi lokal penuh — tapi laporan pemilik dari rumah dan backup jadi sulit, jadi tidak direkomendasikan.




### Varian NestJS di atas Supabase **[TERKUNCI dipilih]**

NestJS **bisa** dipakai bersama Supabase, dengan pembagian peran yang berubah: NestJS menjadi API bisnis utama (validasi sinkronisasi outbox, stok FIFO, kasbon, shift, laporan, scheduler fetch AI Pasar, antrean struk WA), sedangkan Supabase dipakai untuk PostgreSQL + Auth (+ Storage/Realtime bila perlu). Edge Functions tidak lagi menjadi backend utama.

| Aspek | Supabase murni (Paket C) | NestJS + Supabase (hybrid) **[TERKUNCI]** |
|---|---|---|
| Kecepatan MVP | Tercepat, tanpa server sendiri | Lebih lambat: ada aplikasi API + deploy sendiri |
| Struktur kode bisnis | Tersebar di RPC SQL + Edge Functions | Rapi per modul (kasir, stok, kasbon, fetch, WA), mudah diuji |
| Job terjadwal/berat | pg_cron + Edge Functions, ada batas runtime serverless | Worker NestJS bebas durasi, antrean BullMQ/pg-boss |
| Isolasi tenant | RLS sebagai penegak utama | NestJS memverifikasi JWT Supabase dan menegakkan `tenant_id` di setiap query; RLS tetap dipasang sebagai pertahanan lapis kedua, tetapi koneksi database langsung dari NestJS dapat melewati RLS sehingga guard + uji tenant wajib |
| Hosting/biaya | Supabase saja (+ hosting frontend statis) | Supabase + VPS/container untuk NestJS (mis. Docker di VPS kecil/Railway/Render) |
| Jalan keluar vendor | Migrasi SQL standar | Lebih mudah: API sudah milik sendiri, database tinggal dipindah |

Keputusan: **hybrid NestJS + Supabase**, demi fondasi SaaS yang rapi dan nyaman dikembangkan bertahun-tahun, dengan konsekuensi mengelola 1 server kecil — pada dasarnya Paket A dengan database/auth Supabase.


### Next.js atau Vite untuk frontend? **[TERKUNCI: Vite untuk POS, Next.js untuk landing page]**

Aplikasi POS adalah alat kerja terautentikasi yang offline-first dan akan dibungkus Capacitor; ia tidak butuh SEO dan tidak diuntungkan server-side rendering. Karena itu:

| Pilihan | Bentuk | Nilai | Biaya/risiko |
|---|---|---|---|
| **Vite SPA untuk POS + Next.js terpisah untuk landing/marketing SaaS nanti [TERKUNCI dipilih]** | POS React+Vite statis; situs publik Next.js saat jualan SaaS | POS ringan, offline & Capacitor paling mulus; SEO landing tetap dapat Next.js | Dua aplikasi frontend saat tahap SaaS (berbagi komponen/desain sebisa mungkin) |
| Next.js untuk frontend POS (tidak dipilih) | Next.js static export, memanggil API NestJS | Satu framework React yang familiar; routing/file convention rapi | Static export mematikan fitur server Next.js (SSR/API routes/image optimization server), jadi membayar kompleksitas Next tanpa memakai keunggulannya; PWA/service worker & Capacitor perlu penyesuaian ekstra |
| Next.js full-stack menggantikan NestJS | Next.js + API routes/server actions + Supabase | Satu aplikasi untuk web | Membatalkan keputusan NestJS; job terjadwal/antrean WA/fetch tetap butuh worker terpisah; struktur bisnis jangka panjang kurang tegas dibanding modul NestJS |

Keputusan: **POS memakai React+Vite SPA; Next.js dipakai khusus landing page/marketing SaaS nanti.** Backend tetap NestJS + Supabase.

### Pilihan teknologi per lapisan

| Lapisan | Rekomendasi utama | Alternatif | Catatan |
|---|---|---|---|
| Frontend PWA | **React + TypeScript + Vite [TERKUNCI]** (SPA statis) | Next.js static export; Vue; Svelte | Ringan, offline & Capacitor mulus; Next.js khusus landing page |
| UI | Tailwind CSS + komponen Radix/shadcn | Ionic UI; Material UI | Target sentuh besar, mobile-first |
| Offline & sinkronisasi | **Dexie (IndexedDB) + antrean outbox buatan sendiri** dengan idempotency key | RxDB; PowerSync/ElectricSQL (sinkronisasi Postgres siap pakai, berbayar); PouchDB/CouchDB | Outbox sendiri paling terkendali untuk aturan POS (shift, kasbon, stok); RxDB/PowerSync mempercepat tapi menambah ketergantungan |
| Service worker PWA | vite-plugin-pwa (Workbox) | Tulis manual | Cache shell + aset, mode offline, strategi update aman untuk kasir |
| State & data frontend | TanStack Query + Zustand | Redux Toolkit | Query untuk data server, Zustand untuk keranjang/UI |
| Backend API | **NestJS (TypeScript) [TERKUNCI]** | Fastify; Laravel (PHP); Django/FastAPI (Python); Go (Fiber) | Satu bahasa dengan frontend; Laravel kuat bila tim terbiasa PHP |
| Database | **PostgreSQL** | MySQL/MariaDB; SQLite (hanya 1 kedai, tidak untuk SaaS) | Relasional untuk transaksi/laporan; RLS untuk isolasi tenant |
| ORM/query | Drizzle ORM | Prisma | Drizzle ringan & dekat SQL; Prisma nyaman tapi lebih berat |
| Autentikasi | Login pemilik (email/WA OTP) + **PIN kasir**, sesi/JWT sendiri atau Better Auth | Supabase Auth; Keycloak (berlebihan untuk MVP) | PIN kasir harus bisa diverifikasi offline setelah login pertama |
| BaaS | **Supabase [TERKUNCI]** (Postgres + Auth + Storage/Realtime) | — | Database/auth terkelola; API bisnis tetap NestJS milik sendiri, sinkronisasi offline tetap outbox sendiri |
| Antrean & penjadwalan | **pg-boss** (antrean di Postgres, tanpa Redis) | BullMQ + Redis; cron sederhana + tabel job | Untuk fetch AI Pasar & kirim struk WA; pg-boss paling sedikit komponen |
| Ekstraksi AI fetching | **API Groq [TERKUNCI]** + validasi skema Zod | Ollama model lokal ±4B; parser saja tanpa LLM | Hanya konten publik; hasil wajib lolos validasi |
| WhatsApp struk owner | **WhatsApp Business Cloud API (Meta) langsung** | BSP/gateway resmi Indonesia | Hindari otomasi nomor pribadi tidak resmi (risiko blokir) |
| Hosting | **VPS kecil + Docker + Caddy** (HTTPS otomatis) | Railway/Render/Fly.io; Cloudflare Pages (frontend) + VPS (backend) | VPS paling murah & portabel untuk SaaS awal |
| Mobile app (nanti) | **Capacitor Android [TERKUNCI]** | TWA; Flutter/React Native | Dari codebase PWA yang sama |
| Pembayaran (V2) | Midtrans / Xendit (QRIS) | — | Di luar MVP tunai + kasbon |
| Kualitas & operasi | Vitest + Playwright, GitHub Actions, Sentry, backup `pg_dump` terjadwal ke penyimpanan S3-compatible | — | Uji offline & sinkronisasi wajib otomatis |

**Tiga paket stack yang masuk akal:**

- **Paket A — TypeScript full-stack:** React+Vite PWA + NestJS + PostgreSQL sendiri. Yang terkunci adalah variannya: Vite POS + NestJS + Supabase, Next.js untuk landing SaaS.
- **Paket B — Laravel:** Vue/React PWA + Laravel + PostgreSQL/MySQL. Cocok bila pengembang lebih fasih PHP; antrean/scheduler bawaan Laravel matang. Frontend tetap SPA statis agar Capacitor-ready.
- **Paket C — Supabase cepat:** React PWA + Supabase murni. Tidak dipilih; yang terkunci adalah varian **hybrid NestJS + Supabase** di atas (API bisnis NestJS, database/auth Supabase, outbox sendiri, RLS lapis kedua, biaya Pro dianggarkan sebelum produksi, jalan keluar ke Postgres sendiri dijaga lewat migrasi SQL standar).

### Jalur konversi ke mobile app [TERKUNCI: PWA dulu, Capacitor Android nanti]

PWA MVP **dirancang Capacitor-ready sejak awal** agar konversi ke mobile app adalah pembungkusan, bukan penulisan ulang:

| Jalur | Cara | Kapan dipilih |
|---|---|---|
| **PWA saja (MVP)** | Install dari browser, satu codebase web | Kedai pertama; update instan tanpa store |
| **Capacitor (rekomendasi konversi)** | Codebase web yang sama dibungkus shell native Android/iOS; fitur native lewat plugin (kamera/barcode, Bluetooth printer/timbangan, push, secure storage, SQLite) | Saat jualan SaaS butuh Play Store/App Store, printer Bluetooth, atau push yang andal |
| TWA (Trusted Web Activity) | PWA diterbitkan ke Play Store saja | Jalan pintas Android bila belum butuh plugin native |
| Flutter/React Native/native | Tulis ulang UI (backend & API tetap dipakai) | Hanya bila WebView terbukti tidak cukup (performa/hardware khusus) — bukan rencana awal |

Syarat desain agar Capacitor-ready (wajib sejak MVP):
- Frontend berupa SPA hasil build statis; backend/API terpisah dan diakses lewat HTTPS (tidak bergantung server-side rendering).
- Akses perangkat (penyimpanan offline, kamera, notifikasi, printer) lewat lapisan abstraksi platform: implementasi web untuk PWA, plugin native untuk Capacitor. Penyimpanan offline dapat naik dari IndexedDB ke SQLite plugin tanpa mengubah logika sinkronisasi.
- UI mobile-first: safe area, target sentuh besar, tombol back Android, keyboard tidak menutupi input, tidak bergantung hover.
- Yang **tidak berubah** saat konversi: backend, database multi-tenant, pipeline fetching AI Pasar, struk WA owner, dan aturan bisnis.

Pemicu konversi (bukan sekadar gaya): kebutuhan listing Play Store untuk kepercayaan SaaS, printer/timbangan Bluetooth, push notification andal, atau penyimpanan offline yang lebih kuat. **Urutan terkunci: PWA MVP → Capacitor Android saat SaaS → iOS menyusul bila ada permintaan nyata.**

Biaya & proses yang harus dianggarkan saat konversi: akun developer store (Apple berbayar tahunan), signing & build per platform, pengujian perangkat nyata kelas bawah, dan peninjauan store — termasuk uji tertutup Play Store untuk akun personal baru dan aturan Apple soal aplikasi yang hanya membungkus website, sehingga versi mobile wajib membawa nilai native nyata (offline penuh, barcode, printer/push). Update fitur web dapat tetap cepat, tetapi perubahan native/plugin mengikuti rilis store.

## 13. Pipeline & Alur Sistem

Bab ini mengunci bagaimana data bergerak dari ujung ke ujung. Prinsipnya: **kasir tidak pernah menunggu server** (offline-first), **server adalah sumber kebenaran setelah sinkronisasi**, dan **semua pekerjaan terjadwal/antrean berjalan di worker NestJS**, bukan di perangkat kasir.

### 13.1 Peta komponen & aliran data

```mermaid
flowchart LR
    subgraph Perangkat["Perangkat kedai"]
        PWA["PWA POS<br/>React + Vite<br/>Dexie / IndexedDB + Outbox"]
    end
    subgraph Server["Server"]
        API["NestJS API<br/>auth guard, tenant guard,<br/>validasi bisnis"]
        WORKER["NestJS Worker<br/>scheduler + antrean pg-boss"]
        DB[("Supabase PostgreSQL<br/>data tenant + RLS")]
        AUTH["Supabase Auth"]
    end
    subgraph Eksternal["Layanan eksternal"]
        SUMBER["Sumber harga pasar<br/>PIHPS / Bapanas / SP2KP /<br/>pemda & pasar induk"]
        GROQ["API Groq<br/>ekstraksi JSON"]
        WA["WhatsApp Business API<br/>struk ke owner"]
    end
    LANDING["Next.js Landing Page<br/>(tahap SaaS)"]

    PWA -->|"login"| AUTH
    PWA -->|"HTTPS + JWT<br/>sinkronisasi outbox"| API
    API -->|"verifikasi JWT"| AUTH
    API -->|"transaksi DB<br/>tenant_id terikat"| DB
    WORKER -->|"fetch terjadwal"| SUMBER
    WORKER -->|"ekstraksi sumber<br/>tidak terstruktur"| GROQ
    WORKER -->|"simpan market_prices,<br/>antrean struk"| DB
    WORKER -->|"kirim struk owner"| WA
    LANDING -.->|"daftar SaaS (V2)"| API
```

### 13.2 Alur bisnis harian (ujung ke ujung)

```mermaid
flowchart TD
    A["Malam / pagi dini hari<br/>Worker fetch harga pasar"] --> B["Data pasar tersimpan<br/>+ acuan & saran harga"]
    B --> C["Pemilik buka Harga Hari Ini<br/>setujui / ubah harga"]
    C --> D["Belanja pasar dicatat<br/>stok & batch FIFO masuk"]
    D --> E["Kasir buka shift<br/>modal kas awal"]
    E --> F{"Transaksi"}
    F -->|"tunai"| G["Bayar tunai<br/>kas shift bertambah"]
    F -->|"kasbon"| H["Piutang pelanggan<br/>kas tidak bertambah"]
    G --> I["Stok berkurang FIFO<br/>struk masuk antrean WA owner"]
    H --> I
    I --> F
    F -->|"pelunasan kasbon"| J["Uang tunai masuk kas<br/>piutang berkurang"]
    J --> F
    F -->|"tutup hari"| K["Tutup shift & hitung kas<br/>selisih tercatat"]
    K --> L["Laporan harian<br/>omzet, margin, susut,<br/>piutang, utang supplier"]
```

### 13.3 Pipeline sinkronisasi offline (outbox)

Setiap perubahan di perangkat (transaksi, kasbon, pelunasan, stok, shift) ditulis **dulu** ke IndexedDB beserta satu baris outbox berisi `operation_id` (UUID dari klien), jenis operasi, payload, `tenant_id`, `store_id`, waktu kejadian di perangkat, dan nomor urut per perangkat. UI langsung selesai tanpa menunggu jaringan.

```mermaid
sequenceDiagram
    participant K as PWA Kasir
    participant O as Outbox (IndexedDB)
    participant N as NestJS API
    participant D as Supabase PostgreSQL
    K->>O: simpan transaksi + operation_id
    K-->>K: tampil selesai (offline pun bisa)
    loop saat online, berurutan per perangkat
        O->>N: kirim operasi + JWT
        N->>N: verifikasi JWT, tenant, peran, PIN/shift
        N->>D: BEGIN; cek operation_id sudah pernah diproses?
        alt belum pernah
            N->>D: terapkan operasi (stok FIFO, kas, kasbon) + catat operation_id
            N->>D: COMMIT
            N-->>O: ACK sukses
        else sudah pernah (retry)
            N-->>O: ACK sukses (idempoten, tidak diterapkan dua kali)
        else konflik bisnis
            N-->>O: ACK konflik + alasan
            O-->>K: tandai perlu tinjauan pemilik
        end
        O->>O: hapus/tandai operasi selesai
    end
    N-->>K: data terbaru ditarik (harga, stok, piutang) dengan cursor versi
```

Aturan pipeline sinkronisasi:

- **Idempoten:** `operation_id` unik per tenant di server; pengiriman ulang tidak menggandakan transaksi, stok, kas, atau piutang.
- **Berurutan per perangkat**, tetapi operasi antar-perangkat boleh tiba tidak berurutan; server memvalidasi terhadap keadaan terbaru (mis. stok tidak boleh minus tanpa peringatan, shift harus terbuka, limit kasbon).
- **Konflik tidak menimpa diam-diam:** operasi yang ditolak server masuk daftar tinjauan pemilik dengan alasan; data lokal tidak dihapus.
- **Penarikan data (pull)** memakai cursor `updated_at`/versi per tabel agar hemat kuota; harga hari ini, katalog, stok, dan piutang selalu versi terakhir yang diketahui perangkat, diberi label waktu sinkronisasi terakhir.
- Status yang selalu terlihat di kasir: online/offline, jumlah antrean belum terkirim, dan sinkronisasi terakhir.

### 13.4 Pipeline fetching AI Pasar

Berjalan penuh di worker NestJS, terjadwal pagi sebelum buka, siang, dan sore (jam dapat diatur per wilayah). Data pasar dipakai bersama per wilayah, bukan di-fetch ulang per kedai.

```mermaid
flowchart TD
    S["Scheduler NestJS<br/>pagi / siang / sore"] --> F["Fetch per sumber<br/>konektor terpisah"]
    F --> T{"Sumber terstruktur?"}
    T -->|"ya: PIHPS/Bapanas/SP2KP"| P["Parser deterministik<br/>tanpa LLM"]
    T -->|"tidak: pemda/pasar induk/<br/>daftar harga supplier"| G["Ekstraksi Groq<br/>JSON skema ketat"]
    P --> V["Validasi programatik<br/>skema, rentang harga,<br/>satuan, tanggal, lonjakan"]
    G --> V
    V -->|"lolos"| N["Normalisasi komoditas & satuan<br/>simpan market_prices + bukti asal"]
    V -->|"meragukan"| Q["Antrean tinjauan manusia<br/>tidak tampil sebagai acuan"]
    F -->|"gagal"| R["Retry backoff terjadwal<br/>data terakhir berlabel basi"]
    N --> H["Harga Hari Ini<br/>acuan per sumber + saran harga rumus"]
    H --> O{"Pemilik"}
    O -->|"setujui/ubah"| HP["Harga jual hari ini berlaku"]
    O -->|"tolak"| HM["Harga manual pemilik"]
```

Aturan pipeline fetching:

- Setiap sumber punya konektor sendiri; satu sumber gagal tidak menggagalkan sumber lain.
- Groq hanya menerima konten publik sumber harga; tidak ada data transaksi/stok kedai yang dikirim.
- Hasil ekstraksi yang tidak lolos validasi tidak pernah tampil sebagai acuan.
- Saran harga dihitung rumus deterministik dan hanya berlaku setelah disetujui pemilik.
- Kegagalan total menampilkan data terakhir + label basi; kasir tidak terpengaruh.

### 13.5 Pipeline struk WhatsApp owner

```mermaid
flowchart LR
    T["Shift ditutup & tersinkron<br/>ke server"] --> A["Antrean pg-boss<br/>job rekap shift"]
    A --> W["Worker NestJS<br/>susun pesan struk"]
    W --> WA["WhatsApp Business API"]
    WA -->|"terkirim"| S["Status: terkirim"]
    WA -->|"gagal"| R["Retry backoff<br/>maks. percobaan terjadwal"]
    R --> W
    R -->|"habis"| G["Status: gagal<br/>terlihat di laporan, bisa kirim ulang manual"]
```

Aturan: **satu rekap per shift** terkirim ke WA owner (kunci idempoten per `shift_id`), berisi omzet, kas tunai, kasbon baru/terbayar, selisih kas, dan item terlaris; rekap masuk antrean setelah tutup shift tersinkron; mode per transaksi tersedia sebagai pengaturan.

### 13.6 Alur autentikasi & isolasi tenant

1. Pemilik login lewat Supabase Auth; PWA menerima JWT.
2. PWA mengirim JWT ke NestJS; NestJS memverifikasi JWT dan mengambil keanggotaan tenant/peran dari database — bukan dari klaim yang bisa diubah klien.
3. Setiap query NestJS terikat `tenant_id`/`store_id` dari keanggotaan tersebut; RLS di PostgreSQL menjadi lapis kedua untuk akses langsung.
4. Kasir memakai PIN yang diverifikasi lokal setelah login pertama di perangkat, agar tetap bisa bekerja offline; operasi kasir tetap divalidasi server saat sinkronisasi.
5. Uji otomatis antar-tenant wajib: pengguna tenant A tidak boleh membaca/menulis data tenant B lewat jalur mana pun.

### 13.7 Pipeline pengembangan & rilis (CI/CD)

```mermaid
flowchart LR
    DEV["Kode di repo<br/>apps/pos (Vite), apps/api (NestJS),<br/>apps/landing (Next.js, nanti),<br/>migrasi SQL"] --> CI["CI: lint, typecheck,<br/>unit test, uji sinkronisasi &<br/>antar-tenant, build"]
    CI --> STG["Staging<br/>Supabase proyek staging +<br/>API staging"]
    STG -->|"lolos uji"| PROD["Produksi<br/>frontend statis, container NestJS,<br/>migrasi DB terkontrol"]
    PROD --> MON["Pantau: error, antrean outbox/job,<br/>kegagalan fetch & WA, backup"]
```

Aturan rilis: migrasi database selalu lewat file SQL di repo dan dijalankan terkontrol (bukan klik dashboard); rilis frontend PWA memakai strategi update service worker yang tidak mengganggu kasir di tengah shift; backup database terjadwal dengan uji pulih berkala; rahasia (Groq, WA, kredensial DB) hanya di environment server.

### 13.8 Penanganan kegagalan (ringkas)

| Kegagalan | Perilaku sistem |
|---|---|
| Internet kedai mati | Kasir, harga terakhir, stok terakhir, kasbon, dan shift tetap jalan; operasi masuk outbox |
| Server NestJS mati | Sama seperti offline; sinkronisasi & struk WA menyusul saat server hidup |
| Supabase tidak terjangkau | API menolak sinkronisasi dengan aman; outbox di perangkat tidak hilang |
| Fetch sumber harga gagal | Retry terjadwal; acuan terakhir tampil berlabel basi; input acuan manual tersedia |
| Groq gagal/limit | Sumber terstruktur tetap jalan; ekstraksi diantrekan ulang; tidak ada acuan karangan |
| WhatsApp API gagal | Retry backoff; status gagal terlihat dan bisa kirim ulang; transaksi tidak terpengaruh |
| Perangkat kasir hilang/rusak | Data yang sudah tersinkron aman di server; data belum tersinkron di perangkat itu berisiko hilang — karena itu status antrean selalu terlihat |

## 14. Risiko

| Risiko | Mitigasi |
|---|---|
| Kasir enggan input karena merasa lebih lambat dari kalkulator | Tombol favorit, tombol berat cepat, uji kecepatan dengan kasir asli sebelum kunci UI |
| Stok tidak pernah akurat karena susut tidak dicatat | Opname cepat sore hari, penyesuaian 2 ketukan, laporan selisih tanpa menghukum |
| Harga pagi tidak diperbarui | Layar Harga Hari Ini jadi langkah pertama sebelum buka shift |
| Data offline bentrok antar 2 kasir | Nomor struk per perangkat, sinkron idempoten, stok minus diperingatkan bukan diblokir |
| Struk WA membanjiri owner & biaya pesan membengkak | Default rekap tutup shift (terkunci); pantau biaya gateway WA sejak kedai pertama |
| Nomor WA diblokir karena otomasi tidak resmi | Hanya jalur WhatsApp Business API resmi/gateway resmi; tidak mengotomasi nomor pribadi |
| Scope membengkak (minta fitur e-commerce dll) | MVP dikunci Bab 6.1; sisanya antre V2 |
| Over-engineering SaaS sebelum ada kedai kedua | Hanya fondasi tak terlihat di MVP (Bab 5); billing/daftar mandiri menunggu kedai kedua nyata |
| Data bocor antar-kedai saat jadi SaaS | Isolasi tenant di server + uji otomatis sejak MVP, bukan ditambal nanti |
| Sumber harga resmi tidak menyediakan API / melarang pengambilan otomatis | Verifikasi akses & syarat di Fase 0; siapkan jalur izin resmi dan sumber lapis 4–5 sebagai cadangan |
| Komoditas sayur daun tidak ada di sumber resmi | Jujur soal cakupan; andalkan harga beli sendiri + info pemda/pasar induk; jangan mengarang harga |
| AI mengarang angka / saran menyesatkan | Angka hanya dari data ter-fetch & POS, wajib sumber+tanggal; rumus saran deterministik; persetujuan pemilik |
| Biaya AI membengkak saat SaaS | Fetching bersifat batch & data pasar dipakai bersama per wilayah (bukan per kedai), jadi biaya ekstraksi nyaris tetap walau tenant bertambah; cache hasil fetch per sumber/wilayah |
| Ekstraksi AI salah baca harga/nama komoditas | Skema JSON ketat, validasi rentang & lonjakan, antrean tinjauan manusia, bukti asal tersimpan, acuan tidak pernah mengubah harga sendiri |
| Isolasi tenant bocor (guard NestJS/RLS) / kredensial tersebar | Penegakan tenant dari keanggotaan DB + uji antar-tenant otomatis, RLS semua tabel, kredensial hanya di server, audit sebelum kedai kedua |
| Proyek Supabase Free di-pause / tidak ada backup | Free hanya pengembangan; Pro $25/bulan sebelum produksi atau backup eksternal terjadwal + uji pulih |
| Konversi mobile tertunda karena PWA tidak siap dibungkus | Syarat Capacitor-ready di Bab 12 dipatuhi sejak MVP; uji bungkus Android sekali di akhir MVP |
| Sumber fetch berubah format / tidak bisa diakses | Konektor per sumber terpisah, pantauan kegagalan fetch, data terakhir berlabel basi, input acuan manual sebagai cadangan |

## 15. Keputusan Terbuka — **sudah dijawab 20 Desember 2026**

Sudah terkunci: **mulai 1 kedai → SaaS** (Bab 5), **AI hanya untuk fetching/ekstraksi data pasar harian via Groq, bukan tanya-jawab** (Bab 7.10), **Vite PWA + Hybrid NestJS + Supabase (Next.js landing nanti), offline-first, tunai saja + kasbon masuk MVP, timbangan manual, struk WA owner saja, Rupiah, Capacitor Android nanti saat SaaS** (Bab 5 & 12), **brand Tampah + bento Pasar Segar Modern** (Bab 10).

Jawaban pemilik untuk keputusan yang sebelumnya terbuka:

1. **Wilayah: Meulaboh, Aceh (Kabupaten Aceh Barat).** Pasar induk acuan: **Pasar Induk Bina Usaha Meulaboh**. PIHPS Bank Indonesia memiliki titik pantau Kota Meulaboh, sehingga acuan wilayah AI Pasar memakai PIHPS Meulaboh/Aceh + Panel Harga Bapanas/SP2KP Aceh Barat + sumber lokal Pasar Bina Usaha/pemda Aceh Barat (akses & syaratnya diverifikasi Fase 0). Harga lokal terbukti sangat berfluktuasi (mis. cabai merah Meulaboh dilaporkan Rp60–85 ribu/kg sepanjang Okt–Des 2026), jadi label sumber + tanggal pada acuan wajib.
2. **1 kasir, pemilik ikut jadi kasir.** Perangkat **HP iOS dan Android, bukan tablet** — desain **phone-first**: grid 2 kolom, bar keranjang bawah, bottom sheet berat adalah pengalaman utama; tablet/laptop tetap didukung sebagai bonus. PWA iOS harus diuji khusus (instalasi, penyimpanan offline, tidak ada Background Sync).
3. **Harga grosir warung: nanti (V2)**, bukan MVP. Kolom data disiapkan agar tidak perlu migrasi menyakitkan.
4. **Belanja & input pembelian: kasir (warga sekitar kedai).** Peran kasir karena itu punya akses input pembelian/stok masuk, dengan audit siapa menginput; persetujuan harga tetap pemilik.
5. **Tidak ada barang non-sayur** di kedai pertama — katalog MVP murni sayur/komoditas dapur sejenisnya; template katalog tetap bisa menampung kategori lain untuk kedai SaaS berikutnya.
6. **Struk WA owner: rekap per tutup shift** (bukan per transaksi).
7. **SaaS dijual ke kedai-kedai sayur** — segmen awal sama dengan kedai pertama; ekspansi ke lapak pangan lain setelah terbukti.

## 16. Rencana Bertahap

| Fase | Isi | Kriteria lulus |
|---|---|---|
| **0. Kunci PRD** | Kunci scope MVP, **verifikasi akses & syarat sumber data pasar** (PIHPS/Bapanas/SP2KP/pemda), **uji ekstraksi Groq pada 1 sumber tidak terstruktur** | PRD v1.0 disetujui; minimal 1 sumber harga terbukti bisa diambil sah & terjadwal dan hasil ekstraksinya lolos validasi |
| **1. Fondasi** | Login/peran, produk, satuan, harga | Master data kedai terinput |
| **2. Kasir** | Keranjang, input berat manual, bayar tunai, struk WA owner, shift, offline-first | Uji transaksi nyata 1 hari, termasuk mode offline |
| **3. Stok & belanja** | Pembelian, batch FIFO, susut, opname | Stok sistem ≈ fisik ±5% |
| **4. Kasbon & laporan** | Piutang/utang, laporan harian, ekspor | Pemilik tutup hari tanpa buku |
| **4b. AI Pasar (fetching)** | Scheduler + konektor sumber, ekstraksi AI sumber tidak terstruktur + validasi + antrean tinjauan, acuan di Harga Hari Ini, saran harga rumus + persetujuan | Data pasar segar tampil sebelum buka ≥ 6 dari 7 hari uji; tidak ada hasil ekstraksi tak tervalidasi yang tampil sebagai acuan |
| **5. Uji lapangan** | Pakai penuh 14 hari, perbaiki gesekan | Metrik Bab 3 tercapai |
| **6. Validasi SaaS** | Onboard manual kedai ke-2 & ke-3 dari template yang sama | Kedai lain jalan tanpa ubah kode khusus |
| **7. SaaS publik** | Daftar mandiri, billing, panel tenant (Bab 6.2) | Ada kedai berbayar di luar lingkaran sendiri |
| **8. Mobile app** | Bungkus Capacitor Android → Play Store, lalu iOS bila perlu (Bab 12) | Aplikasi terpasang dari store di perangkat kasir kedai pelanggan |

---

*Dokumen hidup: setiap keputusan baru dipindahkan menjadi asumsi terkunci dan menaikkan versi PRD.*
