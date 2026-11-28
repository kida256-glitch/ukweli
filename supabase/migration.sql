-- Ukweli: off-chain INDEX of on-chain proofs. Solana is the source of truth;
-- this table only makes perceptual-similarity lookups and thumbnails fast.
-- Rows are inserted exclusively by the server (service role) after it has
-- read the proof account from chain.

create extension if not exists pgcrypto;

create table if not exists public.proofs (
  id            uuid primary key default gen_random_uuid(),
  sha256        text unique not null check (sha256 ~ '^[0-9a-f]{64}$'),
  phash         text not null check (phash ~ '^[0-9a-f]{16}$'),
  owner         text not null,
  pda           text not null,
  tx_signature  text not null,
  caption       text,
  thumbnail_url text,
  created_at    timestamptz not null default now()
);

create index if not exists proofs_created_at_idx on public.proofs (created_at desc);

alter table public.proofs enable row level security;

-- Public read
drop policy if exists "proofs are publicly readable" on public.proofs;
create policy "proofs are publicly readable"
  on public.proofs for select
  to anon, authenticated
  using (true);

-- No INSERT/UPDATE/DELETE policies: only the service role (which bypasses RLS) can write.
revoke insert, update, delete on public.proofs from anon, authenticated;

-- Storage bucket for small JPEG thumbnails (public read, server-side writes only).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('thumbnails', 'thumbnails', true, 262144, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "thumbnails are publicly readable" on storage.objects;
create policy "thumbnails are publicly readable"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'thumbnails');
