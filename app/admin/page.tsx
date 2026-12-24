import { AdminHeader } from '@/components/admin/AdminHeader';
import { StatsBar } from '@/components/admin/StatsBar';
import { DiagnosticTable } from '@/components/admin/DiagnosticTable';
import { getServerSupabase } from '@/lib/supabase';
import type { DiagnosticStatus } from '@/lib/labels';
import { originLabel } from '@/lib/origin';

interface DiagnosticRow {
  id: string;
  reference: string;
  status: DiagnosticStatus;
  device: string;
  brand: string;
  model: string;
  full_name: string;
  problems: string[];
  source: string | null;
  created_at: string;
}

async function getDiagnostics(): Promise<DiagnosticRow[]> {
  const supabase = getServerSupabase();
  const { data, error } = await supabase
    .from('diagnostics')
    .select(
      'id, reference, status, device, brand, model, full_name, problems, source, created_at'
    )
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    console.error('[admin] failed to fetch diagnostics:', error);
    return [];
  }
  return (data ?? []) as DiagnosticRow[];
}

/** Demandes des 30 derniers jours par origine, la plus fréquente d'abord. */
function countOrigins(diagnostics: DiagnosticRow[]): [string, number][] {
  const since = Date.now() - 30 * 86_400_000;
  const counts = new Map<string, number>();
  for (const d of diagnostics) {
    if (Date.parse(d.created_at) < since) continue;
    const origin = originLabel(d.source);
    counts.set(origin, (counts.get(origin) ?? 0) + 1);
  }
  return Array.from(counts).sort((a, b) => b[1] - a[1]);
}

export default async function AdminDashboardPage() {
  const diagnostics = await getDiagnostics();
  const origins = countOrigins(diagnostics);

  return (
    <>
      <AdminHeader />
      <div className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
        <header className="mb-10">
          <p className="font-mono text-[11px] tracking-[0.2em] text-emerald uppercase">
            Tableau de bord
          </p>
          <h1 className="mt-3 text-hero text-ink">Demandes de diagnostic</h1>
          <p className="mt-3 max-w-xl text-[15px] text-ink-500">
            Vue d'ensemble des demandes reçues. Cliquez sur une référence pour ouvrir le ticket
            complet et mettre à jour le statut.
          </p>
        </header>

        <section className="mb-10" aria-label="Statistiques">
          <StatsBar diagnostics={diagnostics} />
        </section>

        {origins.length > 0 && (
          <section className="mb-10 rounded-2xl border border-ink/10 bg-bone p-5 lg:p-6">
            <h2 className="font-mono text-[10px] tracking-[0.2em] text-ink-400 uppercase">
              Origine des demandes · 30 derniers jours
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {origins.map(([origin, count]) => (
                <li key={origin} className="max-w-full break-words rounded-xl bg-mist/60 px-3 py-1.5 text-sm text-ink">
                  {origin} : <strong className="font-medium">{count}</strong>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-ink-400">
              Les appels ne sont pas comptés : demandez au client comment il vous a connu.
            </p>
          </section>
        )}

        <section aria-label="Liste des demandes">
          <DiagnosticTable diagnostics={diagnostics} />
        </section>

        {diagnostics.length >= 200 && (
          <p className="mt-6 text-center text-xs text-ink-400">
            Affichage des 200 demandes les plus récentes.
          </p>
        )}
      </div>
    </>
  );
}
