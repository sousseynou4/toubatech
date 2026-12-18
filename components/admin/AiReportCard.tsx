'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Loader2, AlertCircle } from 'lucide-react';
import type { AiReport } from '@/lib/ai-diagnostic';

const CONFIDENCE_STYLES: Record<AiReport['confidence'], string> = {
  haute: 'bg-emerald/10 text-emerald',
  moyenne: 'bg-amber-100 text-amber-800',
  faible: 'bg-red-50 text-red-700',
};

/** Rapport de l'agent IA (prix proposé + marche à suivre) et bouton pour le (re)lancer. */
export function AiReportCard({ diagnosticId, report, processedAt }: { diagnosticId: string; report: AiReport | null; processedAt: string | null }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function analyze() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/diagnostics/${diagnosticId}/ai`, { method: 'POST' });
      const json = await res.json().catch(() => ({}));
      // Session expirée : le middleware redirige vers la page de connexion (200 en HTML, sans ok).
      if (!res.ok || !json.ok) throw new Error(json.error ?? 'Session expirée : reconnectez-vous puis réessayez.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analyse impossible.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={analyze}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald px-4 py-2 text-sm text-white transition-colors hover:bg-emerald/90 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? 'Analyse en cours…' : report ? "Relancer l'analyse" : 'Analyser avec l’IA'}
        </button>
        <span className="text-xs text-ink-400">
          {loading
            ? 'Compter 15 à 40 secondes.'
            : processedAt
              ? `Dernière analyse : ${new Date(processedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}`
              : 'Propose un prix et les étapes de réparation à partir de la demande du client.'}
        </span>
      </div>

      {error && (
        <p className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" /> {error}
        </p>
      )}

      {report && (
        <>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-2xl font-medium tracking-tight text-ink">
                {report.total_min_eur === report.total_max_eur ? `${report.total_min_eur} €` : `${report.total_min_eur} – ${report.total_max_eur} €`}
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${CONFIDENCE_STYLES[report.confidence]}`}>
                Confiance {report.confidence}
              </span>
              <span className="text-xs text-ink-400">· {report.duration}</span>
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-700">{report.summary}</p>
          </div>

          {report.lines.length > 0 && (
            <table className="w-full text-sm">
              <tbody>
                {report.lines.map((l, i) => (
                  <tr key={i} className="border-t border-ink/8 align-top">
                    <td className="py-2 pr-3">
                      <p className="text-ink">{l.label}</p>
                      <p className="text-xs text-ink-400">{l.basis}</p>
                    </td>
                    <td className="whitespace-nowrap py-2 text-right font-medium text-ink">
                      {l.min_eur === l.max_eur ? `${l.min_eur} €` : `${l.min_eur} – ${l.max_eur} €`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-ink-400 uppercase">Marche à suivre — technicien</p>
            <ol className="mt-3 space-y-3">
              {report.tasks.map((t, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-ink font-mono text-[11px] text-bone">{i + 1}</span>
                  <div>
                    <p className="text-sm font-medium text-ink">{t.title}</p>
                    <p className="text-sm leading-relaxed text-ink-500">{t.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <ReportList title="Pièces à prévoir" items={report.parts} />
            <ReportList title="Vigilance" items={report.risks} />
            <ReportList title="À demander au client" items={report.questions} />
          </div>

          <p className="text-[11px] text-ink-400">
            Proposition de l&apos;IA, à vérifier avant de l&apos;annoncer. Le brouillon pour le client est disponible dans « Message au client ».
          </p>
        </>
      )}
    </div>
  );
}

function ReportList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="font-mono text-[10px] tracking-[0.18em] text-ink-400 uppercase">{title}</p>
      <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-ink-600">
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
    </div>
  );
}
