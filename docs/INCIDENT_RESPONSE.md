# Incident Response — Tampah

1. Nilai dampak: endpoint/data apa, sejak kapan, tenant mana.
2. Containment: rotasi `TAMPAH_API_TOKEN`/`TAMPAH_SINKRON_TOKEN`/service key
   terkait di Vercel & Supabase; cabut token perangkat.
3. Eradication: perbaiki akar masalah, tambah uji regresi.
4. Recovery: deploy, verifikasi health + sinkron, pantau log Vercel/Supabase.
5. Post-incident: catat kronologi, data terdampak, tindak lanjut; beri tahu
   owner kedai bila data kasbon/transaksi terdampak.
Jangan mencatat secret/PIN/token di log atau dokumen insiden.
