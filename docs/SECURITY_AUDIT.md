# Security Audit — Tampah (20 Desember 2026)

Metode: code review manual seluruh repo + uji regresi lokal
(`apps/api/test/uji-keamanan.mjs`). Skill Strix terpasang, tetapi Strix CLI
**tidak dijalankan**: Docker tidak tersedia di environment ini dan tidak ada
akun/akses Strix Cloud yang diberikan. Tidak ada pentest destruktif ke produksi.
`npm audit` tidak bisa jalan di environment ini (registry menolak endpoint
audit, 403 policy) — dijalankan di CI GitHub Actions (`.github/workflows/keamanan.yml`).
Tidak ditemukan pola secret (API key/token/private key) di repo.

## Temuan
| ID | Severity | Temuan | Status |
|---|---|---|---|
| TAM-01 | CRITICAL | API tanpa autentikasi server; tenant pilot tetap; siapa pun bisa POST operasi sinkron & rekap WA | **Mitigasi sebagian**: token admin fail-closed untuk endpoint sensitif; token perangkat untuk sinkron bila `TAMPAH_SINKRON_TOKEN` diatur. Auth penuh Supabase JWT + keanggotaan tenant **belum** — sisa risiko CRITICAL sampai env token diatur & JWT diterapkan |
| TAM-02 | HIGH | SSRF: `/ai-pasar/ekstrak` fetch URL bebas dari klien | Diperbaiki: token admin + allowlist host + https + blokir IP privat/metadata + validasi redirect/DNS + timeout + cap 1MB |
| TAM-03 | HIGH | CORS `enableCors()` default (semua origin) | Diperbaiki: allowlist `tampah.vercel.app` + localhost dev, bisa diubah via `CORS_ORIGINS` |
| TAM-04 | MEDIUM | Tanpa rate limit / batas body / validasi skema ketat | Diperbaiki: rate limit per IP, body ≤256kb, operasi ≤100, payload ≤32kb, field allowlist, tipe operasi allowlist |
| TAM-05 | MEDIUM | PIN hash SHA-256 cepat, tanpa lockout | Diperbaiki: PBKDF2-HMAC-SHA256 210k iterasi + garam acak + migrasi otomatis hash lama + lockout berlipat |
| TAM-06 | MEDIUM | Error/detail internal bisa bocor (pesan Groq/WA/fetch) | Diperbaiki: filter galat global, pesan generik, detail hanya log server |
| TAM-07 | MEDIUM | Tanpa security header (API & PWA) | Diperbaiki: nosniff, frame DENY, CSP, HSTS, referrer/permissions policy |
| TAM-08 | LOW | RLS aktif tapi policy tenant belum eksplisit; constraint DB longgar | Migration `0002_keamanan.sql`: revoke anon, policy baca per tenant, constraint tipe & ukuran payload. **Belum diterapkan ke Supabase cloud** (perlu dijalankan owner) |
| TAM-09 | MEDIUM | Rate limit & antrean WA in-memory per instance serverless | Diterima sementara; pindah ke store bersama (Supabase/Redis) sebelum skala SaaS |
| TAM-10 | LOW | `.env.example` duplikat kunci & tidak lengkap | Diperbaiki: placeholder saja + env keamanan terdokumentasi |

## Klasifikasi data
- Public: harga pasar acuan, katalog.
- Internal: konfigurasi sumber, status pipeline.
- Confidential: transaksi, kasbon (nama/telepon/piutang), shift, laporan owner.
- Restricted: PIN hash, token API/perangkat, service key Supabase, kunci Groq/WA.
