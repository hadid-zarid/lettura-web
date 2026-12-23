-- Jalankan setelah situs terpasang di Vercel dan dua rahasia di Vault sudah dibuat
-- (alamat_situs dan kunci_tugas, lihat PANDUAN.md). Aman dijalankan ulang.

create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
begin
  if (select count(*) from vault.decrypted_secrets
      where name in ('alamat_situs', 'kunci_tugas') and coalesce(decrypted_secret, '') <> '') <> 2 then
    raise exception 'Buat dulu rahasia alamat_situs dan kunci_tugas di Vault.';
  end if;
end $$;

-- Berita tiap 30 menit.
select cron.schedule('lettura-berita', '*/30 * * * *', $$
  select net.http_post(
    url := (select rtrim(decrypted_secret, '/') from vault.decrypted_secrets where name = 'alamat_situs') || '/api/tugas/berita',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'kunci_tugas')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$$);

-- Jadwal, hasil, dan klasemen tiap jam.
select cron.schedule('lettura-laga', '17 * * * *', $$
  select net.http_post(
    url := (select rtrim(decrypted_secret, '/') from vault.decrypted_secrets where name = 'alamat_situs') || '/api/tugas/laga',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'kunci_tugas')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$$);

-- FPL dipanggil tiap jam. Situs sendiri yang melewatinya bila data belum 6 jam dan deadline masih lebih dari 24 jam.
select cron.schedule('lettura-fpl', '7 * * * *', $$
  select net.http_post(
    url := (select rtrim(decrypted_secret, '/') from vault.decrypted_secrets where name = 'alamat_situs') || '/api/tugas/fpl',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'kunci_tugas')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$$);

-- Skuad dan statistik pemain sekali sehari, pukul 04.40 WIB.
select cron.schedule('lettura-pemain', '40 21 * * *', $$
  select net.http_post(
    url := (select rtrim(decrypted_secret, '/') from vault.decrypted_secrets where name = 'alamat_situs') || '/api/tugas/pemain',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'kunci_tugas')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$$);
