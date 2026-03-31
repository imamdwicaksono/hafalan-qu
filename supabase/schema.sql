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
