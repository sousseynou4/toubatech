-- ════════════════════════════════════════════════════════════════════════
-- TOUBA TECH — Comptes : dépenses et sommes encaissées sans facture
-- À exécuter une fois dans Supabase › SQL Editor (peut être relancé sans risque).
-- Les factures réglées ne sont PAS recopiées ici : la page Comptes les lit
-- directement dans invoices / invoice_payments.
-- ════════════════════════════════════════════════════════════════════════

create table if not exists public.cash_entries (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('income', 'expense')),
  entry_date   date not null,
  label        text not null,
  category     text not null,
  amount_cents int  not null check (amount_cents > 0),
  method       text not null,
  created_at   timestamptz not null default now()
);

-- Données privées : aucune règle publique, donc illisible avec la clé publique du site.
alter table public.cash_entries enable row level security;

-- Vérification : une ligne « cash_entries | true » doit s'afficher.
select relname as table_creee, relrowsecurity as protegee from pg_class where oid = 'public.cash_entries'::regclass;
