-- Historique des messages envoyés aux clients depuis l'admin (fiche d'une demande).
-- À exécuter une fois dans Supabase › SQL Editor. Relançable sans risque.
-- Sans cette table, les emails partent quand même ; seul l'historique dans l'admin manque.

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

-- Lecture et écriture uniquement côté serveur (clé service_role) : aucune policy.
alter table public.diagnostic_messages enable row level security;
