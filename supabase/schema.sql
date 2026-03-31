create extension if not exists "pgcrypto";

create table if not exists public.hafalan_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  surah_name text not null,
  ayah_start integer not null check (ayah_start > 0),
  ayah_end integer not null check (ayah_end >= ayah_start),
  target_type text not null check (target_type in ('Target Baru', 'Murajaah')),
  status text not null check (status in ('Selesai', 'Murajaah')),
  murajaah_date date not null,
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.hafalan_entries enable row level security;

drop policy if exists "Allow public read hafalan entries" on public.hafalan_entries;
drop policy if exists "Allow public insert hafalan entries" on public.hafalan_entries;

create policy "Users can read own hafalan entries"
on public.hafalan_entries
for select
using (auth.uid() = user_id);

create policy "Users can insert own hafalan entries"
on public.hafalan_entries
for insert
with check (auth.uid() = user_id);

create policy "Users can update own hafalan entries"
on public.hafalan_entries
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own hafalan entries"
on public.hafalan_entries
for delete
using (auth.uid() = user_id);

create table if not exists public.quran_ayahs (
  surah_number integer not null check (surah_number between 1 and 114),
  ayah_number integer not null check (ayah_number > 0),
  arabic text not null,
  arabic_tajweed text not null,
  transliteration text not null,
  translation text not null,
  page_number integer not null check (page_number > 0),
  juz_number integer not null check (juz_number > 0),
  word_count integer not null default 0 check (word_count >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (surah_number, ayah_number)
);

create index if not exists quran_ayahs_surah_ayah_idx
on public.quran_ayahs (surah_number, ayah_number);

alter table public.quran_ayahs enable row level security;

drop policy if exists "Public can read quran ayahs" on public.quran_ayahs;

create policy "Public can read quran ayahs"
on public.quran_ayahs
for select
using (true);
