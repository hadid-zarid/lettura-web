-- Tabel Lettura. Hanya server (kunci rahasia) yang boleh membaca dan menulis:
-- RLS menyala tanpa policy, dan hak anon/authenticated dicabut.

create table public.berita (
  id bigint generated always as identity primary key,
  tautan text not null unique,
  judul text not null,
  sumber text not null,
  media text not null,
  tier smallint not null check (tier between 1 and 3),
  bahasa text not null,
  terbit timestamptz not null,
  klub text[] not null default '{}',
  liga text[] not null default '{}',
  timnas boolean not null default false,
  cedera boolean not null default false,
  gambar text,
  tahap smallint not null default 0 check (tahap between 0 and 7),
  dibuat timestamptz not null default now()
);
create index berita_terbit_idx on public.berita (terbit desc);
create index berita_klub_idx on public.berita using gin (klub);
create index berita_liga_idx on public.berita using gin (liga);
create index berita_tahap_idx on public.berita (terbit desc) where tahap > 0;
create index berita_timnas_idx on public.berita (terbit desc) where timnas;

create table public.sumber_status (
  sumber text primary key,
  dicoba timestamptz not null,
  berhasil timestamptz,
  jumlah integer not null default 0,
  galat text
);

-- Data jadi yang disimpan utuh: 'fpl', 'laga', 'riwayat' (catatan pemain tiap pekan), dan 'pemain:<liga>'.
create table public.simpanan (
  kunci text primary key,
  isi jsonb not null,
  diperbarui timestamptz not null default now()
);

create table public.pengaturan (
  id smallint primary key default 1 check (id = 1),
  id_tim bigint check (id_tim > 0),
  klub_pantau text[] not null default '{semen-padang}'
);
insert into public.pengaturan (id) values (1);

create table public.tugas_log (
  id bigint generated always as identity primary key,
  tugas text not null,
  selesai timestamptz not null default now(),
  berhasil boolean not null,
  catatan text not null
);
create index tugas_log_idx on public.tugas_log (tugas, selesai desc);

alter table public.berita enable row level security;
alter table public.sumber_status enable row level security;
alter table public.simpanan enable row level security;
alter table public.pengaturan enable row level security;
alter table public.tugas_log enable row level security;

revoke all on public.berita, public.sumber_status, public.simpanan, public.pengaturan, public.tugas_log from anon, authenticated;
grant select, insert, update, delete on public.berita, public.sumber_status, public.simpanan, public.pengaturan, public.tugas_log to service_role;
grant usage on all sequences in schema public to service_role;
