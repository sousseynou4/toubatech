import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Mail, Phone, Calendar, MapPin, FileText, PenLine } from 'lucide-react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { StatusSelect } from '@/components/admin/StatusSelect';
import { NotesEditor } from '@/components/admin/NotesEditor';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { AiReportCard } from '@/components/admin/AiReportCard';
import { CustomerMessageComposer } from '@/components/admin/CustomerMessageComposer';
import { PriceCard } from '@/components/admin/crm/PriceCard';
import { getServerSupabase } from '@/lib/supabase';
import { isAiReport } from '@/lib/ai-diagnostic';
import { partsFor, siteTotalCents, type PartPrice } from '@/lib/crm';
import { travelLabel } from '@/lib/deplacement';
import { originLabel } from '@/lib/origin';
import { readPrices } from '@/lib/tarifs';
import {
  DEVICE_LABELS,
  PROBLEM_LABELS,
  INCIDENT_LABELS,
  PICKUP_LABELS,
  TIME_LABELS,
  STATUS_LABELS,
  type DiagnosticStatus,
} from '@/lib/labels';

interface DiagnosticDetail {
  id: string;
  reference: string;
  status: DiagnosticStatus;
  device: string;
  brand: string;
  model: string;
  color: string | null;
  problems: string[];
  problem_details: string | null;
  incident: string;
  incident_details: string | null;
  full_name: string;
  email: string;
  phone: string;
  pickup: string;
  city: string | null;
  travel_cents: number | null;
  price_cents: number | null;
  part_cost_cents: number | null;
  part_supplier: string | null;
  preferred_date: string | null;
  preferred_time: string | null;
  consent_given: boolean;
  ai_report: Record<string, unknown> | null;
  ai_processed_at: string | null;
  estimated_cost_min: number | null;
  estimated_cost_max: number | null;
  technician_notes: string | null;
  source: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  updated_at: string;
}

async function getDiagnostic(reference: string): Promise<DiagnosticDetail | null> {
  const supabase = getServerSupabase();
  const { data, error } = await supabase
    .from('diagnostics')
    .select('*')
    .eq('reference', reference)
    .single();

  if (error || !data) {
    return null;
  }
  return data as DiagnosticDetail;
}

interface SentMessage {
  id: string;
  subject: string;
  body: string;
  status: string | null;
  created_at: string;
}

/** null = table absente (migration-domicile-suivi.sql pas encore exécutée). */
async function getMessages(diagnosticId: string): Promise<SentMessage[] | null> {
  const { data, error } = await getServerSupabase()
    .from('diagnostic_messages')
    .select('id, subject, body, status, created_at')
    .eq('diagnostic_id', diagnosticId)
    .order('created_at', { ascending: false });
  return error ? null : (data as SentMessage[]);
}

/** Pièces relevées pour cette demande. Une lecture impossible n'empêche pas d'ouvrir la fiche. */
async function getParts(d: DiagnosticDetail): Promise<PartPrice[]> {
  const { data, error } = await getServerSupabase()
    .from('part_prices')
    .select('id, supplier, brand, model, problem, quality, price_cents, checked_on')
    .eq('brand', d.brand);
  if (error) console.error('[admin] part prices read failed:', error);
  return partsFor((data ?? []) as PartPrice[], d.brand, d.model, d.problems);
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default async function DiagnosticDetailPage({
  params,
}: {
  params: { reference: string };
}) {
  const diagnostic = await getDiagnostic(params.reference);
  if (!diagnostic) {
    notFound();
  }
  const aiReport = isAiReport(diagnostic.ai_report) ? diagnostic.ai_report : null;
  const [messages, parts, prices] = await Promise.all([getMessages(diagnostic.id), getParts(diagnostic), readPrices()]);
  const hasColor = ['smartphone', 'tablette'].includes(diagnostic.device);

  return (
    <>
      <AdminHeader />
      <div className="mx-auto max-w-6xl px-5 py-10 md:px-8 md:py-12">
        {/* Back nav */}
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-xs text-ink-500 transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Toutes les demandes
        </Link>

        {/* Header */}
        <header className="mt-6 flex flex-col gap-6 border-b border-ink/8 pb-8 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-mono text-lg font-medium tracking-tight text-ink md:text-xl">
                {diagnostic.reference}
              </p>
              <StatusBadge status={diagnostic.status} />
            </div>
            <h1 className="mt-3 text-h1 text-ink">
              {diagnostic.brand} {diagnostic.model}
            </h1>
            <p className="mt-1.5 text-sm text-ink-500">
              {DEVICE_LABELS[diagnostic.device] ?? diagnostic.device} ·{' '}
              {formatDateTime(diagnostic.created_at)}
            </p>
            {(diagnostic.color || hasColor) && (
              <p className="mt-1.5 text-sm text-ink">
                Couleur : {diagnostic.color ?? <span className="text-amber-700">non indiquée, à demander avant de commander la pièce</span>}
              </p>
            )}
          </div>

          <div className="w-full md:w-72">
            <p className="mb-2 font-mono text-[10px] tracking-[0.18em] text-ink-400 uppercase">
              Statut du ticket
            </p>
            <StatusSelect
              diagnosticId={diagnostic.id}
              initialStatus={diagnostic.status}
            />
          </div>
        </header>

        {/* Main two-column layout */}
        <div className="mt-10 grid gap-8 lg:grid-cols-3">
          {/* Left column — content */}
          <div className="space-y-8 lg:col-span-2">
            <Card title="Client">
              <ContactGrid
                fullName={diagnostic.full_name}
                email={diagnostic.email}
                phone={diagnostic.phone}
              />
            </Card>

            <Card title="Problème identifié">
              <div className="flex flex-wrap gap-2">
                {diagnostic.problems.map((problem) => (
                  <span
                    key={problem}
                    className="inline-flex items-center rounded-full bg-ink/5 px-3 py-1 text-sm text-ink"
                  >
                    {PROBLEM_LABELS[problem] ?? problem}
                  </span>
                ))}
              </div>
              {diagnostic.problem_details && (
                <Quote>{diagnostic.problem_details}</Quote>
              )}
            </Card>

            <Card title="Historique & contexte">
              <p className="text-[15px] text-ink">
                {INCIDENT_LABELS[diagnostic.incident] ?? diagnostic.incident}
              </p>
              {diagnostic.incident_details && (
                <Quote>{diagnostic.incident_details}</Quote>
              )}
            </Card>

            <Card title="Agent IA — prix proposé et marche à suivre" eyebrowAccent>
              <AiReportCard
                diagnosticId={diagnostic.id}
                report={aiReport}
                processedAt={diagnostic.ai_processed_at}
              />
              {diagnostic.ai_report && !aiReport && (
                <pre className="mt-4 overflow-x-auto rounded-lg bg-ink-700 p-4 text-xs text-bone">
                  {JSON.stringify(diagnostic.ai_report, null, 2)}
                </pre>
              )}
            </Card>

            <section id="prix">
              <Card title="Prix et marge" eyebrowAccent>
                <PriceCard
                  diagnosticId={diagnostic.id}
                  initial={{
                    price: diagnostic.price_cents ?? null,
                    travel: diagnostic.travel_cents ?? null,
                    part: diagnostic.part_cost_cents ?? null,
                    supplier: diagnostic.part_supplier ?? '',
                  }}
                  siteTotal={siteTotalCents(prices, diagnostic.brand, diagnostic.model, diagnostic.problems)}
                  parts={parts}
                />
              </Card>
            </section>

            <section id="message">
              <Card title="Message au client" eyebrowAccent>
                <CustomerMessageComposer
                  diagnosticId={diagnostic.id}
                  reference={diagnostic.reference}
                  device={`${diagnostic.brand} ${diagnostic.model}`}
                  email={diagnostic.email}
                  phone={diagnostic.phone}
                  currentStatus={diagnostic.status}
                  aiDraft={aiReport?.customer_message ?? null}
                  price={diagnostic.price_cents ?? null}
                  travel={diagnostic.travel_cents ?? null}
                  town={diagnostic.pickup === 'domicile' ? diagnostic.city ?? '' : null}
                  parcel={diagnostic.pickup === 'point-relais'}
                  askColor={hasColor && !diagnostic.color}
                />
                <div className="mt-8 border-t border-ink/8 pt-6">
                  <p className="font-mono text-[10px] tracking-[0.18em] text-ink-400 uppercase">
                    Messages envoyés
                  </p>
                  {messages === null ? (
                    <p className="mt-3 text-xs text-ink-400">
                      Historique pas encore activé : exécutez supabase/migration-domicile-suivi.sql dans Supabase › SQL Editor.
                    </p>
                  ) : messages.length === 0 ? (
                    <p className="mt-3 text-xs text-ink-400">Aucun message envoyé depuis l&apos;admin.</p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {messages.map((m) => (
                        <li key={m.id}>
                          <details className="rounded-xl bg-mist/40 px-4 py-3">
                            <summary className="cursor-pointer text-sm text-ink">
                              <span className="font-medium">{m.subject}</span>
                              <span className="ml-2 text-xs text-ink-400">
                                {formatDateTime(m.created_at)}
                                {m.status ? ` · ${STATUS_LABELS[m.status as DiagnosticStatus] ?? m.status}` : ''}
                              </span>
                            </summary>
                            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-600">{m.body}</p>
                          </details>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Card>
            </section>

            {/* Technician notes — editable */}
            <Card title="Espace technicien" eyebrowAccent>
              <NotesEditor
                diagnosticId={diagnostic.id}
                initialNotes={diagnostic.technician_notes ?? ''}
              />
            </Card>
          </div>

          {/* Right column — meta */}
          <aside className="space-y-6">
            <Card title="Prise en charge" compact>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald" />
                  <p className="text-ink">
                    {PICKUP_LABELS[diagnostic.pickup] ?? diagnostic.pickup}
                    {diagnostic.city && (
                      <span className="block text-ink-500">{travelLabel(diagnostic.city, diagnostic.travel_cents)}</span>
                    )}
                  </p>
                </div>
                {diagnostic.preferred_date && (
                  <div className="flex items-start gap-2.5">
                    <Calendar className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald" />
                    <div>
                      <p className="text-ink">{formatDate(diagnostic.preferred_date)}</p>
                      {diagnostic.preferred_time && (
                        <p className="text-xs text-ink-400">
                          {TIME_LABELS[diagnostic.preferred_time] ??
                            diagnostic.preferred_time}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Card>

            <Card title="Métadonnées" compact>
              <dl className="space-y-3 text-xs">
                <MetaRow label="Reçue le" value={formatDateTime(diagnostic.created_at)} />
                <MetaRow
                  label="Mise à jour"
                  value={formatDateTime(diagnostic.updated_at)}
                />
                <MetaRow label="Origine" value={originLabel(diagnostic.source)} mono />
                {diagnostic.ip_address && (
                  <MetaRow label="IP" value={diagnostic.ip_address} mono />
                )}
                <MetaRow
                  label="Consentement RGPD"
                  value={diagnostic.consent_given ? '✓ Accordé' : 'Saisi par vous'}
                />
              </dl>
            </Card>

            <Card title="Actions rapides" compact>
              <div className="flex flex-col gap-2">
                <Link
                  href={`/admin/${diagnostic.reference}/fiche`}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-3 py-2 text-xs text-bone transition-colors hover:bg-ink-700"
                >
                  <PenLine className="h-3 w-3" />
                  Fiche à faire signer
                </Link>
                <Link
                  href={`/admin/factures/nouvelle?diagnostic=${encodeURIComponent(diagnostic.reference)}`}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-3 py-2 text-xs text-bone transition-colors hover:bg-ink-700"
                >
                  <FileText className="h-3 w-3" />
                  Créer la facture
                </Link>
                <a
                  href="#message"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-ink/10 px-3 py-2 text-xs text-ink-600 transition-colors hover:border-ink/25 hover:text-ink"
                >
                  <Mail className="h-3 w-3" />
                  Écrire au client
                </a>
                <a
                  href={`tel:${diagnostic.phone.replace(/\s/g, '')}`}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-ink/10 px-3 py-2 text-xs text-ink-600 transition-colors hover:border-ink/25 hover:text-ink"
                >
                  <Phone className="h-3 w-3" />
                  Appeler le client
                </a>
              </div>
            </Card>
          </aside>
        </div>
      </div>
    </>
  );
}

/* ──────────────────────────────────── helpers ──────────────────────────────────── */

function Card({
  title,
  eyebrowAccent,
  compact,
  children,
}: {
  title: string;
  eyebrowAccent?: boolean;
  compact?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`rounded-2xl border border-ink/10 bg-bone ${compact ? 'p-5' : 'p-6 md:p-7'}`}
    >
      <p
        className={`font-mono text-[10px] tracking-[0.2em] uppercase ${
          eyebrowAccent ? 'text-emerald' : 'text-ink-400'
        }`}
      >
        {title}
      </p>
      <div className={compact ? 'mt-4' : 'mt-5'}>{children}</div>
    </section>
  );
}

function ContactGrid({
  fullName,
  email,
  phone,
}: {
  fullName: string;
  email: string;
  phone: string;
}) {
  return (
    <div className="space-y-3">
      <p className="text-[17px] font-medium tracking-tight text-ink">{fullName}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {email && (
          <a
            href={`mailto:${email}`}
            className="group inline-flex items-center gap-2 rounded-lg bg-mist/40 px-3 py-2 text-sm text-ink-600 transition-colors hover:bg-mist hover:text-ink"
          >
            <Mail className="h-3.5 w-3.5 text-ink-400 group-hover:text-emerald" />
            <span className="truncate font-mono text-[13px]">{email}</span>
          </a>
        )}
        <a
          href={`tel:${phone.replace(/\s/g, '')}`}
          className="group inline-flex items-center gap-2 rounded-lg bg-mist/40 px-3 py-2 text-sm text-ink-600 transition-colors hover:bg-mist hover:text-ink"
        >
          <Phone className="h-3.5 w-3.5 text-ink-400 group-hover:text-emerald" />
          <span className="font-mono text-[13px]">{phone}</span>
        </a>
      </div>
    </div>
  );
}

function Quote({ children }: { children: React.ReactNode }) {
  return (
    <blockquote className="mt-4 border-l-2 border-emerald/40 bg-emerald/5 px-4 py-3 text-sm leading-relaxed text-ink-700">
      <p className="whitespace-pre-line">{children}</p>
    </blockquote>
  );
}

function MetaRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="font-mono text-[10px] tracking-[0.15em] text-ink-400 uppercase">
        {label}
      </dt>
      <dd
        className={`text-right text-[12px] text-ink ${mono ? 'font-mono' : ''}`}
        style={{ maxWidth: '60%' }}
      >
        {value}
      </dd>
    </div>
  );
}
