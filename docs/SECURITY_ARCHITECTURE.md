# Security Architecture — Tampah

Komponen: PWA offline-first (IndexedDB + outbox) → NestJS API (Vercel
serverless) → Supabase Postgres (RLS) + Groq (ekstraksi publik) + WhatsApp
Business API. Trust boundary utama: perangkat kasir (tidak tepercaya penuh),
API publik, dan secret server.

## STRIDE ringkas
| Ancaman | Skenario | Kontrol |
|---|---|---|
| Spoofing | Orang asing POST operasi/rekap | Token admin fail-closed; token perangkat sinkron; roadmap JWT Supabase + keanggotaan |
| Tampering | Payload operasi dimanipulasi/raksasa | Skema ketat, cap ukuran, idempoten operationId, constraint DB |
| Repudiation | Sangkalan transaksi | Audit harga, operasi tersimpan dengan waktu perangkat & server |
| Information disclosure | Status/config/error bocor | Endpoint status ber-token, error generik, header keamanan |
| DoS | Banjir request / fetch mahal | Rate limit per IP, cap body, timeout semua fetch keluar |
| Elevation | Kasir membuka layar owner; SSRF ke metadata | Role gating perangkat + PIN PBKDF2/lockout; allowlist host + blokir IP privat |

Catatan jujur: role gating kasir/owner saat ini di perangkat (PIN lokal),
belum ditegakkan server per pengguna. Itu celah utama sebelum SaaS multi-tenant.
