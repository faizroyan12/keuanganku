-- Tahap 1: fondasi pencatatan keuangan
-- Jalankan di Supabase (SQL Editor) atau simpan di supabase/migrations/

-- ============ CATEGORIES ============
create table public.categories (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name       text not null,
  type       text not null check (type in ('income', 'expense')),
  created_at timestamptz not null default now(),
  unique (user_id, name, type)
);

-- ============ TRANSACTIONS ============
create table public.transactions (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  category_id bigint references public.categories (id) on delete set null,
  type        text not null check (type in ('income', 'expense')),
  amount      numeric(15, 2) not null check (amount > 0),
  occurred_on date not null default current_date,
  note        text,
  merchant    text,                       -- dipakai nanti saat scan nota (Tahap 2)
  receipt_path text,                      -- path file nota di Supabase Storage (Tahap 2)
  created_at  timestamptz not null default now()
);

-- ============ INDEXES ============
-- FK tidak otomatis di-index di Postgres, dan kolom ini dipakai RLS + filter
create index categories_user_id_idx on public.categories (user_id);
create index transactions_category_id_idx on public.transactions (category_id);
-- query utama: transaksi milik user, diurutkan per tanggal (filter per bulan)
create index transactions_user_date_idx on public.transactions (user_id, occurred_on desc);

-- ============ ROW LEVEL SECURITY ============
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

-- (select auth.uid()) dibungkus agar dievaluasi sekali, bukan per baris
create policy categories_own on public.categories
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy transactions_own on public.transactions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Beri akses Data API ke role authenticated (RLS tetap membatasi baris per user)
grant select, insert, update, delete on public.categories, public.transactions to authenticated;
