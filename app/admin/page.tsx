import Link from 'next/link';
import { UserPlus } from 'lucide-react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { DiagnosticTable } from '@/components/admin/DiagnosticTable';
import { MonthCard } from '@/components/admin/crm/MonthCard';
import { ReadError } from '@/components/admin/crm/ReadError';
import { TodoCard } from '@/components/admin/crm/TodoCard';
import { monthName } from '@/lib/comptes';
import { averageRepair, isWon, leftCents, monthForecast, todoList, type CrmRequest } from '@/lib/crm';
import { readCrm } from '@/lib/crm-data';
import { todayParis } from '@/lib/invoice';
import { originLabel } from '@/lib/origin';

const LISTED = 200;

/** Demandes des 30 derniers jours par origine, la plus fréquente d'abord. */
function countOrigins(requests: CrmRequest[]) {
  const since = Date.now() - 30 * 86_400_000;
  const counts = new Map<string, { asked: number; won: number }>();
  for (const r of requests) {
    if (Date.parse(r.created_at) < since) continue;
    const origin = originLabel(r.source);
    const { asked, won } = counts.get(origin) ?? { asked: 0, won: 0 };
    counts.set(origin, { asked: asked + 1, won: won + Number(isWon(r)) });
  }
  return Array.from(counts).sort((a, b) => b[1].asked - a[1].asked);
}

export default async function AdminDashboardPage() {
  const crm = await readCrm().catch((error) => console.error('[admin] read failed:', error));
  if (!crm) return <ReadError title="Tableau de bord" />;

  const today = todayParis();
  const average = averageRepair(crm.requests, crm.parts, crm.prices);
  const origins = countOrigins(crm.requests);

  return (
    <>
      <AdminHeader />
      <div className="mx-auto max-w-7xl space-y-8 px-5 py-8 md:px-8 md:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-medium tracking-tight text-ink">Tableau de bord</h1>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/admin/affiche" className="text-sm text-ink underline underline-offset-4">Affiche des tarifs</Link>
            <Link href="/admin/nouveau" className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-bone transition-colors hover:bg-ink-700">
              <UserPlus className="h-4 w-4" aria-hidden="true" /> Ajouter un client
            </Link>
          </div>
        </div>

        {/* Sur téléphone : le mois, ce qu'il y a à faire, puis l'origine des clients. */}
        <div className="grid items-start gap-6 lg:grid-cols-3 lg:grid-rows-[auto_1fr]">
          <div className="lg:col-span-2">
            <MonthCard
              forecast={monthForecast(crm, today)}
              margin={leftCents(average.price, average.part)}
              month={monthName(today.slice(0, 7))}
            />
          </div>
          <div className="lg:row-span-2">
            <TodoCard todos={todoList(crm, today)} />
          </div>
          {origins.length > 0 && (
            <section aria-labelledby="origins-title" className="rounded-2xl border border-ink/10 bg-bone px-5 pb-2 pt-5 md:px-7 lg:col-span-2">
              <table className="w-full text-sm text-ink">
                <caption id="origins-title" className="pb-2 text-left text-[15px] font-medium tracking-tight">
                  D&apos;où viennent vos clients, 30 derniers jours
                </caption>
                <thead className="text-xs text-ink-500">
                  <tr>
                    <th scope="col" className="py-2 text-left font-normal">Origine</th>
                    <th scope="col" className="py-2 pl-3 text-right font-normal">Demandes</th>
                    <th scope="col" className="py-2 pl-3 text-right font-normal">Clients gagnés</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/8 border-t border-ink/8">
                  {origins.map(([origin, { asked, won }]) => (
                    <tr key={origin}>
                      <th scope="row" className="break-words py-2.5 text-left font-normal">{origin}</th>
                      <td className="py-2.5 pl-3 text-right tabular-nums">{asked}</td>
                      <td className="py-2.5 pl-3 text-right tabular-nums">{won}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>

        <section id="demandes" aria-labelledby="requests-title" className="scroll-mt-32">
          <h2 id="requests-title" className="text-[15px] font-medium tracking-tight text-ink">
            Demandes ({crm.requests.length})
          </h2>
          <div className="mt-3">
            <DiagnosticTable diagnostics={crm.requests.slice(0, LISTED)} />
          </div>
          {crm.requests.length > LISTED && (
            <p className="mt-4 text-center text-xs text-ink-500">
              Les {LISTED} plus récentes. Les autres sont dans <Link href="/admin/clients" className="underline underline-offset-4">Clients</Link>.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
