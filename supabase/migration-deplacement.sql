-- ════════════════════════════════════════════════════════════════════════
-- TOUBA TECH — Frais de déplacement, à changer dans Admin › Tarifs
-- À exécuter une fois dans Supabase › SQL Editor. Relancé, il ne change rien.
-- ════════════════════════════════════════════════════════════════════════

-- Réglages du site, un par ligne. « deplacement » : [{"euros": 10, "towns": ["Lorient", "Lanester"]}, …]
-- Tant que la ligne n'existe pas, le site garde la grille de lib/deplacement.ts.
create table if not exists public.site_settings (
  key   text primary key,
  value jsonb not null
);

-- Lue et modifiée par le site seulement : aucune règle publique.
alter table public.site_settings enable row level security;

notify pgrst, 'reload schema';

select 'Table prête' as resultat;
