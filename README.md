# Tampah — POS Kedai Sayur

*Harga pagi, kasir rapi.*

POS offline-first untuk kedai sayur: kasir satuan campur (kg/ons/ikat), harga harian
dengan acuan pasar (AI Pasar fetch via Groq), stok batch FIFO, kasbon, shift kasir,
rekap WhatsApp owner per tutup shift. Mulai 1 kedai di Meulaboh, Aceh Barat,
dirancang SaaS-ready untuk kedai-kedai sayur.

## Struktur

- `apps/pos` — React + TypeScript + Vite, PWA offline-first (Dexie/IndexedDB + outbox), phone-first, Capacitor-ready
- `apps/api` — NestJS: API bisnis, validasi sinkronisasi, scheduler fetch AI Pasar, antrean WA (pg-boss)
- `packages/shared` — tipe & konstanta bersama (satuan, operasi sinkronisasi, format rupiah)
- `supabase/migrations` — skema PostgreSQL + RLS (Supabase Postgres/Auth)
- `docs` — PRD dan hasil verifikasi Fase 0

## Jalan lokal

```bash
npm install
cp .env.example .env   # isi seperlunya
npm run dev:api        # NestJS di :3000
npm run dev:pos        # Vite PWA
```

## Prinsip

- Kasir tidak pernah menunggu server; server sumber kebenaran setelah sinkron.
- Setiap operasi offline idempoten (`operation_id`), retry tidak menggandakan transaksi.
- AI hanya fetch/ekstraksi data pasar publik; harga tidak pernah berubah tanpa persetujuan pemilik.
- Isolasi tenant ditegakkan di NestJS per query, RLS sebagai lapis kedua.
