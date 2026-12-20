-- Seed kedai pertama (jalankan setelah migrasi 0001)
insert into tenants (id, nama) values
  ('00000000-0000-0000-0000-000000000001', 'Kedai Sayur Meulaboh')
on conflict (id) do nothing;

insert into stores (id, tenant_id, nama, wilayah, pasar_acuan) values
  ('00000000-0000-0000-0000-000000000002',
   '00000000-0000-0000-0000-000000000001',
   'Kedai Sayur Meulaboh', 'Meulaboh, Aceh Barat', 'Pasar Induk Bina Usaha Meulaboh')
on conflict (id) do nothing;
