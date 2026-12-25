-- ════════════════════════════════════════════════════════════════════════
-- TOUBA TECH — Tarifs : prix par modèle, à changer dans Admin › Tarifs
-- À exécuter une fois dans Supabase › SQL Editor. Relancé, il ne touche pas à une liste déjà remplie.
-- ════════════════════════════════════════════════════════════════════════

create table if not exists public.repair_prices (
  id         uuid primary key default gen_random_uuid(),
  brand      text not null,
  model      text not null default '',            -- vide : tous les autres modèles de la marque
  prices     jsonb not null default '{}'::jsonb,  -- euros par panne : {"ecran": 129}
  created_at timestamptz not null default now(),
  unique (brand, model)
);

-- Lue et modifiée par le site seulement : aucune règle publique.
alter table public.repair_prices enable row level security;

-- Les prix en ligne le 25/12/2026, puis les autres modèles sans prix (« sur devis »).
insert into public.repair_prices (brand, model, prices)
select * from (
  values
    ('Apple', 'iPhone XR', '{"ecran": 79, "batterie": 69, "charge": 69}'::jsonb),
    ('Apple', 'iPhone 11', '{"ecran": 79, "batterie": 69, "charge": 69}'),
    ('Apple', 'iPhone 12', '{"ecran": 119, "batterie": 79, "charge": 99}'),
    ('Apple', 'iPhone 13', '{"ecran": 129, "batterie": 79, "charge": 99}'),
    ('Apple', 'iPhone 14', '{"ecran": 139, "batterie": 89, "charge": 99}'),
    ('Apple', 'iPhone 15', '{"batterie": 89}'),
    ('Apple', '', '{"oxydation": 89, "micro-soudure": 120}'),
    ('Samsung', 'Galaxy A14', '{"ecran": 124}'),
    ('Samsung', 'Galaxy A15', '{"ecran": 114}'),
    ('Samsung', 'Galaxy A16', '{"ecran": 109}'),
    ('Samsung', 'Galaxy A54', '{"ecran": 144}'),
    ('Samsung', 'Galaxy S22', '{"ecran": 214}'),
    ('Samsung', '', '{"batterie": 79, "vitre-arriere": 45, "oxydation": 89, "micro-soudure": 130}')
  union all
  select 'Apple', 'iPhone ' || m, '{}' from unnest(array[
    'SE (2020)', 'SE (2022)', 'X', 'XS', 'XS Max', '11 Pro', '11 Pro Max', '12 mini', '12 Pro', '12 Pro Max',
    '13 mini', '13 Pro', '13 Pro Max', '14 Plus', '14 Pro', '14 Pro Max', '15 Plus', '15 Pro', '15 Pro Max']) m
  union all
  select 'Samsung', 'Galaxy ' || m, '{}' from unnest(array[
    'A12', 'A13', 'A25', 'A33', 'A34', 'A35', 'A53', 'A55', 'S20 FE', 'S21', 'S21 FE', 'S21 Ultra',
    'S22+', 'S22 Ultra', 'S23', 'S23+', 'S23 Ultra', 'S24', 'S24+', 'S24 Ultra']) m
) as grille
where not exists (select 1 from public.repair_prices);

notify pgrst, 'reload schema';

-- Vérification : une ligne « 52 | 13 » doit s'afficher.
select count(*) as modeles, count(*) filter (where prices <> '{}') as avec_prix from public.repair_prices;
