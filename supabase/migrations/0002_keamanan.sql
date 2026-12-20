-- Hardening: RLS tetap aktif. Tanpa policy = tolak untuk anon/authenticated;
-- service_role (server NestJS) melewati RLS dan wajib dijaga sebagai secret.
-- Policy eksplisit per tenant untuk akses authenticated langsung (lapis kedua).
revoke all on tenants, stores, keanggotaan, produk, operasi_sinkron from anon;
revoke all on harga_pasar from anon;
grant select on harga_pasar to authenticated;

create or replace function public.tenant_saya()
returns setof uuid language sql stable security definer set search_path = public as $$
  select tenant_id from keanggotaan where user_id = auth.uid()
$$;
revoke all on function public.tenant_saya() from public, anon;
grant execute on function public.tenant_saya() to authenticated;

create policy tenants_baca on tenants for select to authenticated
  using (id in (select public.tenant_saya()));
create policy stores_baca on stores for select to authenticated
  using (tenant_id in (select public.tenant_saya()));
create policy keanggotaan_baca on keanggotaan for select to authenticated
  using (user_id = auth.uid());
create policy produk_baca on produk for select to authenticated
  using (tenant_id in (select public.tenant_saya()));
create policy operasi_baca on operasi_sinkron for select to authenticated
  using (tenant_id in (select public.tenant_saya()));
-- Tulis (insert/update/delete) hanya lewat server service_role: tanpa policy tulis.
alter table operasi_sinkron add constraint operasi_tipe_sah check (tipe in
  ('transaksi_baru','pembelian_baru','susut','harga_diterapkan',
   'pelanggan_baru','pelunasan_kasbon','rekap_wa_owner'));
alter table operasi_sinkron add constraint operasi_payload_ukuran
  check (pg_column_size(payload) <= 32768);
