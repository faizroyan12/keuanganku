-- Tahap 2: kolom warna dan anggaran per kategori
alter table public.categories
  add column if not exists color text not null default '#7a8b99',
  add column if not exists budget numeric(15, 2) check (budget is null or budget > 0);
