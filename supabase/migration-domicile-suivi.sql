-- ════════════════════════════════════════════════════════════════════════
-- TOUBA TECH — Domicile, couleur du téléphone, marges et prix des pièces
-- À exécuter une fois dans Supabase › SQL Editor (peut être relancé sans risque).
-- Remplace migration-suivi.sql : l'historique des messages est créé ici aussi.
-- Aucun prix d'achat ici : ce dépôt est public. Ils se saisissent dans Admin › Prix des pièces.
-- ════════════════════════════════════════════════════════════════════════

-- 1. Demandes : couleur, commune, frais de déplacement, prix facturé et pièce achetée
alter table public.diagnostics
  add column if not exists color           text,
  add column if not exists city            text,
  add column if not exists travel_cents    int check (travel_cents >= 0),
  add column if not exists price_cents     int check (price_cents >= 0),
  add column if not exists part_cost_cents int check (part_cost_cents >= 0),
  add column if not exists part_supplier   text;

-- 2. Historique des messages envoyés aux clients
create table if not exists public.diagnostic_messages (
  id            uuid primary key default gen_random_uuid(),
  diagnostic_id uuid not null references public.diagnostics(id) on delete cascade,
  subject       text not null,
  body          text not null,
  sent_to       text not null,
  status        text,          -- statut du dossier au moment de l'envoi
  resend_id     text,          -- id de l'email chez Resend
  created_at    timestamptz not null default now()
);
create index if not exists diagnostic_messages_diagnostic_idx
  on public.diagnostic_messages (diagnostic_id, created_at desc);

-- 3. Prix d'achat des pièces chez vos fournisseurs, TVA comprise (la micro-entreprise ne la récupère pas)
create table if not exists public.part_prices (
  id          uuid primary key default gen_random_uuid(),
  supplier    text not null,
  brand       text not null,
  model       text not null,
  problem     text not null check (problem in ('ecran', 'vitre-arriere', 'batterie', 'charge')),
  quality     text not null default '',
  price_cents int  not null check (price_cents > 0),
  checked_on  date not null default current_date,
  created_at  timestamptz not null default now(),
  unique (supplier, brand, model, problem, quality)
);

-- Données privées : aucune règle publique, donc illisibles avec la clé publique du site.
alter table public.diagnostic_messages enable row level security;
alter table public.part_prices enable row level security;

notify pgrst, 'reload schema';

-- Vérification : une ligne « 6 | true | true » doit s'afficher.
select
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'diagnostics'
      and column_name in ('color', 'city', 'travel_cents', 'price_cents', 'part_cost_cents', 'part_supplier')) as colonnes_ajoutees,
  to_regclass('public.part_prices') is not null as prix_des_pieces,
  to_regclass('public.diagnostic_messages') is not null as historique_des_messages;
