-- Jalankan sekali di Supabase: SQL Editor > New query > tempel > Run.
create table if not exists public.feed_logs (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  chat_id     bigint not null,
  pond        text not null check (char_length(pond) <= 8),
  feed_kg     numeric not null check (feed_kg > 0 and feed_kg <= 100000),
  gain_kg     numeric check (gain_kg > 0 and gain_kg <= 100000),
  source_key  text not null unique  -- satu pesan konfirmasi hanya tersimpan sekali
);
create index if not exists feed_logs_chat on public.feed_logs (chat_id, created_at desc);
-- RLS aktif tanpa policy: hanya server (secret key) yang bisa membaca dan menulis.
alter table public.feed_logs enable row level security;
