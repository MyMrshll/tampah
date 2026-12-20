---
version: alpha
name: Tampah
description: Pasar Segar Modern. POS kedai sayur phone-first, offline-first, terbaca di kedai terang.
colors:
  primary: "#14532D"
  primary-deep: "#0E3D21"
  primary-2: "#166534"
  primary-bright: "#15803D"
  primary-soft: "#DCFCE7"
  accent-cash: "#A3E635"
  accent-kasbon: "#F59E0B"
  danger: "#DC2626"
  danger-ink: "#B91C1C"
  danger-soft: "#FEE2E2"
  warning-soft: "#FEF3C7"
  warning-ink: "#92400E"
  bg: "#FAF7F0"
  surface: "#FFFFFF"
  ink: "#1C2A1E"
  muted: "#5B6B5D"
  border: "#E7DFCE"
  on-primary: "#FFFFFF"
typography:
  total:
    fontFamily: Plus Jakarta Sans
    fontSize: 34px
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  hero-value:
    fontFamily: Plus Jakarta Sans
    fontSize: 38px
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  screen-title:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  tile-value:
    fontFamily: Plus Jakarta Sans
    fontSize: 26px
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  product-name:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.4
rounded:
  mikro: 4px
  sm: 12px
  md: 14px
  banner: 16px
  lg: 18px
  tile: 20px
  sheet: 24px
  pill: 999px
  lingkaran: 50%
spacing:
  xs: 4px
  sm: 8px
  md: 14px
  lg: 18px
  touch: 48px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    height: "{spacing.touch}"
    padding: 22px
  button-cash:
    backgroundColor: "{colors.accent-cash}"
    textColor: "{colors.ink}"
    typography: "{typography.tile-value}"
    rounded: "{rounded.md}"
    height: 60px
  button-kasbon:
    backgroundColor: "{colors.accent-kasbon}"
    textColor: "{colors.ink}"
    typography: "{typography.tile-value}"
    rounded: "{rounded.md}"
    height: 60px
  button-danger:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: "{spacing.touch}"
  button-ghost:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: "{spacing.touch}"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    height: "{spacing.touch}"
    padding: 16px
  chip-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    height: "{spacing.touch}"
    padding: 16px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: "{spacing.touch}"
    padding: 14px
  tile:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.tile-value}"
    rounded: "{rounded.tile}"
    padding: "{spacing.lg}"
  tile-hero:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.hero-value}"
    rounded: "{rounded.tile}"
    padding: "{spacing.lg}"
  product-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.product-name}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  cart-bar:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    height: 60px
    padding: "{spacing.lg}"
  cart-panel:
    backgroundColor: "{colors.primary-deep}"
    textColor: "{colors.on-primary}"
    typography: "{typography.total}"
    rounded: "{rounded.tile}"
    padding: "{spacing.lg}"
  badge-up:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: 10px
  badge-down:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: 10px
  badge-sample:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: 10px
  banner-warning:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.banner}"
    padding: "{spacing.md}"
  banner-error:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.banner}"
    padding: "{spacing.md}"
  banner-success:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.banner}"
    padding: "{spacing.md}"
  nav-active:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: "{spacing.touch}"
  page:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
  muted-text:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
  border-token:
    backgroundColor: "{colors.border}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: 1px
  primary-2-token:
    backgroundColor: "{colors.primary-2}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: "{spacing.touch}"
  primary-bright-token:
    backgroundColor: "{colors.primary-bright}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: "{spacing.touch}"
  danger-token:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: "{spacing.touch}"
---

## Overview

Tampah adalah POS kedai sayur. Konsep visual terkunci: **Pasar Segar Modern**,
phone-first (kasir memakai HP iOS/Android, bukan tablet), offline-first, dan
harus terbaca di kedai terang dengan tangan yang bergerak cepat. Prioritas:
kecepatan sentuh, lalu keterbacaan angka, lalu keindahan brand.

Referensi dashboard Donezo dipakai secara sengaja untuk Beranda owner: kartu
putih radius besar, satu hero hijau tua dengan angka raksasa, statistik bersih,
grafik batang pill hijau dengan arsir diagonal untuk pekan pembanding, sidebar
hanya di layar lebar. Di HP navigasi adalah bottom navigation.

Sumber token nyata: `apps/pos/src/index.css`. File ini adalah spesifikasi
formal dari nilai yang sudah hidup di kode, bukan arah visual baru.

## Colors

Warna adalah bahasa status, bukan dekorasi.

- **Primary (#14532D):** hijau daun tua. Aksi utama, hero, keranjang, navigasi aktif.
- **Accent-cash (#A3E635):** lime. Hanya tombol Tunai. Tidak untuk CTA umum.
- **Accent-kasbon (#F59E0B):** amber. Hanya Kasbon dan peringatan.
- **Danger (#DC2626):** merah cabai. Hanya susut, selisih kas, error, hapus.
- **Bg (#FAF7F0):** krem hangat latar halaman.
- **Surface (#FFFFFF):** kartu dan tile.
- **Ink (#1C2A1E):** teks utama. **Muted (#5B6B5D):** teks sekunder, kontras
  5,3:1 di atas bg dan 5,7:1 di atas putih.
- **Border (#E7DFCE):** garis pemisah hangat.
- **Primary-soft (#DCFCE7):** latar status aktif dan badge turun.
- Teks putih di atas primary berkontras 9,1:1. Ink di atas lime 10,0:1 dan di
  atas amber 7,0:1. Semua pasangan teks fungsional minimal 4,5:1.

Gradien hanya tiga tempat dan semuanya fungsional: hero tile (primary ke
primary-2), panel keranjang (primary ke primary-deep), dan skeleton loading.
Tidak ada gradien teks, orb, glass, atau glow.

## Typography

Satu font aplikasi: **Plus Jakarta Sans**, self-hosted, bobot 400 sampai 800.
Semua angka uang, berat, dan stok memakai `tabular-nums`. Fraunces hanya untuk
headline landing page Next.js nanti, tidak masuk aplikasi kasir.

- Total keranjang 34px ExtraBold, angka hero 38px, judul layar 22px.
- Nama produk 15px Bold, badan teks 13-14px, label dan caption 12px.
- Tidak ada teks fungsional di bawah 12px.
- Marker komoditas memakai emoji atau ikon generik, bukan foto produk.
  Emoji adalah penanda kecepatan pindai di grid kasir, bukan dekorasi copy.

## Layout

- Phone-first. Grid produk 2 kolom, bento 2 kolom, bottom navigation,
  bar keranjang melayang di atas navigasi, sheet dari bawah.
- Layar 900px ke atas: rail kiri 228px, bento 4 kolom, grid produk 4 kolom,
  keranjang panel lengket di kanan.
- Bento disengaja untuk Beranda, Harga Hari Ini, dan laporan: hero 2 kolom,
  tile lebar 2 kolom, tile tunggal 1 kolom. Satu tile, satu tugas, satu angka
  dominan. Kartu produk kasir tetap seragam ukuran dan urutannya demi memori otot.
- Target sentuh minimal 48px untuk semua kontrol. Tombol bayar 60px,
  stepper berat 56px, keypad PIN 64px.
- Safe-area atas dan bawah selalu dihormati. Status online/offline dan jumlah
  antrean sinkron selalu terlihat di header.

## Elevation & Depth

Dua level bayangan saja. Bayangan lembut untuk kartu dan tile di atas krem.
Bayangan hijau dalam hanya untuk elemen melayang yang menuntut tindakan:
bar keranjang, bar terapkan harga, toast. Hierarki datang dari warna dan
ukuran angka, bukan tumpukan bayangan, border, dan glow.

## Shapes

Radius punya peran tetap; setiap nilai di `index.css` memetakan ke satu peran
berikut dan tidak ada nilai lain yang boleh dipakai:

- **4px (`mikro`):** penanda mikro saja — swatch legenda grafik dan ujung
  indikator navigasi aktif. Bukan untuk kartu atau kontrol.
- **12px (`sm`):** inset kecil di dalam kartu, mis. blok rekap riwayat shift.
- **14px (`md`):** tombol dan input — tombol umum termasuk Tunai/Kasbon dan
  stepper manual harga, kolom isian, item navigasi.
- **16px (`banner`):** banner, toast, stepper berat, dan kartu daftar
  (baris pelanggan/pengguna, baris keranjang).
- **18px (`lg`):** kartu produk, bar keranjang melayang, keypad PIN.
- **20px (`tile`):** tile bento dan hero, skeleton loading, panel keranjang
  di layar lebar.
- **24px (`sheet`):** sheet dari bawah (sudut atas saja di HP, semua sudut
  saat menjadi dialog tengah di layar lebar).
- **999px (`pill`):** chip, badge dan lencana, tombol utama dan tombol kunci,
  batang grafik, gagang sheet.
- **50% (`lingkaran`):** elemen lingkaran — titik status dan PIN, avatar
  peran, tombol tutup, panah detail.

Jangan menambah nilai radius baru tanpa peran baru yang tercatat di sini.

## Components

- `button-primary` adalah CTA umum satu-satunya. Lime dan amber tidak pernah
  menjadi CTA umum.
- `button-cash` dan `button-kasbon` berdampingan di keranjang, Tunai lebih
  lebar. Total adalah angka terbesar di layar kasir.
- `tile-hero` memuat satu angka dominan per layar: omzet di Beranda, ringkasan
  keputusan di Harga Hari Ini, kas seharusnya di Shift.
- Setiap layar data punya keadaan loading skeleton, kosong yang mengarahkan,
  error dengan coba lagi, dan label jujur untuk data contoh atau basi.
  Data contoh selalu berlabel "contoh", tidak pernah tampil sebagai data nyata.
- Gerak hanya umpan balik sentuh: skala 0,98 saat ditekan dan kilau skeleton.
  Keduanya mati pada `prefers-reduced-motion: reduce`.

## Do's and Don'ts

- Lakukan: jaga lime hanya untuk Tunai, amber hanya untuk Kasbon/peringatan,
  merah hanya untuk bahaya. Kasir membaca warna sebelum membaca kata.
- Lakukan: tampilkan sumber, tanggal, dan kesegaran setiap acuan harga pasar.
- Lakukan: labeli data contoh dan data basi apa adanya.
- Jangan: memakai foto produk di grid kasir, ikon dekoratif di judul layar,
  atau label yang mengulang informasi di sebelahnya.
- Jangan: menyembunyikan nilai penting di tooltip hover. HP tidak punya hover.
- Jangan: menelan error muat data secara diam-diam. Harga yang gagal dimuat
  harus terlihat, karena kasir bisa menjual dengan harga katalog lama.
- Jangan: menambah font, palet, atau gaya kartu baru di luar token ini tanpa
  keputusan desain baru yang tercatat.
