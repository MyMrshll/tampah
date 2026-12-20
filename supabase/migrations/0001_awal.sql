-- Tampah: skema awal multi-tenant. RLS aktif di semua tabel tenant;
-- NestJS menegakkan keanggotaan tenant per query, RLS lapis kedua.
create extension if not exists pgcrypto;

create table tenants (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  dibuat_pada timestamptz not null default now()
);

create table stores (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id),
  nama text not null,
  wilayah text not null default 'Meulaboh, Aceh Barat',
  pasar_acuan text not null default 'Pasar Induk Bina Usaha Meulaboh',
  dibuat_pada timestamptz not null default now()
);

create table keanggotaan (
  tenant_id uuid not null references tenants(id),
  user_id uuid not null, -- Supabase Auth user
  peran text not null check (peran in ('owner','kasir')),
  primary key (tenant_id, user_id)
);

create table produk (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id),
  store_id uuid not null references stores(id),
  nama text not null,
  kategori text not null,
  ikon text,
  satuan_dasar text not null,
  aktif boolean not null default true
);

create table harga_pasar (
  id uuid primary key default gen_random_uuid(),
  sumber text not null,          -- pihps | bapanas | sp2kp | berita_lokal | manual
  wilayah text not null,
  komoditas text not null,
  harga integer not null check (harga > 0), -- rupiah
  satuan text not null,
  tanggal_data date not null,
  diambil_pada timestamptz not null default now(),
  bukti_url text
);

create table operasi_sinkron (
  operation_id text primary key, -- idempoten dari perangkat
  tenant_id uuid not null references tenants(id),
  store_id uuid not null references stores(id),
  tipe text not null,
  payload jsonb not null,
  dibuat_pada timestamptz not null,
  diterima_pada timestamptz not null default now()
);

alter table tenants enable row level security;
alter table stores enable row level security;
alter table keanggotaan enable row level security;
alter table produk enable row level security;
alter table operasi_sinkron enable row level security;
-- harga_pasar: data publik bersama, baca untuk pengguna terautentikasi
alter table harga_pasar enable row level security;
create policy harga_pasar_baca on harga_pasar for select to authenticated using (true);
