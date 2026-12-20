# Security Configuration — Tampah

Env server (Vercel project tampah-api / .env lokal, jangan commit nilai):
`TAMPAH_API_TOKEN` (wajib produksi; tanpa ini endpoint admin fail-closed),
`TAMPAH_SINKRON_TOKEN` (token perangkat; setelah diatur, simpan nilai sama di
perangkat via localStorage `tampah-token-perangkat`),
`CORS_ORIGINS`, `AI_PASAR_HOST_DIIZINKAN`, `SUPABASE_URL`,
`SUPABASE_SERVICE_KEY`, `GROQ_API_KEY`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`,
`WHATSAPP_NOMOR_OWNER`. Buat token acak ≥32 byte, rotasi bila bocor, pisahkan
per environment. Terapkan `supabase/migrations/0002_keamanan.sql` ke Supabase.
