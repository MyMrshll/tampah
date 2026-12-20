# Security Testing — Tampah

Jalankan: `npm run build && node apps/api/test/uji-keamanan.mjs`
(18 cek: health/header, auth token, SSRF 5 varian, sinkron valid/invalid,
body raksasa, CORS asing/sah, WA tanpa token, 404 tanpa stack, rate limit).
Hasil 20 Des 2026: **18 lulus, 0 gagal** (lokal, data uji).
CI: `.github/workflows/keamanan.yml` (npm audit high, build, uji regresi,
pindai pola secret). Strix belum dijalankan (Docker tidak tersedia).
