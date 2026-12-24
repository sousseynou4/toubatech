import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { CashEntryForm } from '@/components/admin/comptes/CashEntryForm';
import { DeleteEntryButton } from '@/components/admin/comptes/DeleteEntryButton';
import { getServerSupabase } from '@/lib/supabase';
import { formatDateFr, formatEuros, todayParis } from '@/lib/invoice';
import { cashMovements, cashTotals, type CashEntryRow, type InvoiceForCash } from '@/lib/comptes';

export const metadata = { title: 'Comptes — Admin TOUBA TECH' };

const PAGE = 1000;

/** Supabase renvoie au plus 1000 lignes par lecture : sans cette boucle, les totaux seraient faux sans prévenir. */
async function readAll<T>(read: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await read(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    rows.push(...((data ?? []) as T[]));
    if ((data ?? []).length < PAGE) return rows;
  }
}

function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}

function monthName(month: string, withYear = true): string {
  const name = new Intl.DateTimeFormat('fr-FR', { month: 'long', ...(withYear && { year: 'numeric' }), timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export default async function AccountsPage({ searchParams }: { searchParams: { mois?: string } }) {
  const today = todayParis();
  const current = today.slice(0, 7);
  const asked = searchParams.mois ?? '';
  const month = /^20\d{2}-(0[1-9]|1[0-2])$/.test(asked) && asked <= current ? asked : current;
  const year = month.slice(0, 4);

  const supabase = getServerSupabase();
  let movements: ReturnType<typeof cashMovements> | null = null;
  try {
    const [invoices, entries] = await Promise.all([
      readAll<InvoiceForCash>((from, to) =>
        supabase
          .from('invoices')
          .select('number, kind, customer_name, customer_company, total_cents, paid_at, payment_method, invoice_payments(paid_at, amount_cents, method)')
          .order('id')
          .range(from, to)
      ),
      readAll<CashEntryRow>((from, to) =>
        supabase
          .from('cash_entries')
          .select('id, kind, entry_date, label, category, amount_cents, method')
          .gte('entry_date', `${year}-01-01`)
          .lte('entry_date', `${year}-12-31`)
          .order('id')
          .range(from, to)
      ),
    ]);
    movements = cashMovements(invoices, entries);
  } catch (error) {
    console.error('[admin/comptes] fetch failed:', error);
  }

  if (!movements) {
    return (
      <>
        <AdminHeader />
        <div className="mx-auto max-w-6xl px-5 py-10 md:px-8">
          <h1 className="text-2xl font-medium tracking-tight text-ink">Comptes</h1>
          <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            Impossible de lire les comptes. Exécutez supabase/migration-comptes.sql dans Supabase › SQL Editor, puis rechargez la page.
          </p>
        </div>
      </>
    );
  }

  const all = movements;
  const rows = all.filter((m) => m.date.startsWith(month));
  const monthTotals = cashTotals(all, month);
  const yearTotals = cashTotals(all, year);
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`)
    .filter((m) => m <= current)
    .reverse();
  const cards = [
    { label: 'Encaissé', cents: monthTotals.income, cls: 'text-emerald-600' },
    { label: 'Dépensé', cents: monthTotals.expense, cls: 'text-ink' },
    { label: 'Reste', cents: monthTotals.left, cls: monthTotals.left < 0 ? 'text-red-700' : 'text-ink' },
  ];
  const arrow = 'rounded-full border border-ink/12 p-2.5 text-ink-600 transition-colors hover:text-ink';

  return (
    <>
      <AdminHeader />
      <div className="mx-auto max-w-6xl space-y-8 px-5 py-10 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-ink">Comptes</h1>
            <p className="mt-1 text-sm text-ink-500">Visibles par vous seul, jamais sur le site public.</p>
          </div>
          <nav className="flex items-center gap-3" aria-label="Changer de mois">
            <Link href={`/admin/comptes?mois=${shiftMonth(month, -1)}`} aria-label="Mois précédent" className={arrow}>
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <span className="min-w-36 text-center text-sm font-medium text-ink">{monthName(month)}</span>
            {month < current ? (
              <Link href={`/admin/comptes?mois=${shiftMonth(month, 1)}`} aria-label="Mois suivant" className={arrow}>
                <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <span className={`${arrow} opacity-30`} aria-hidden="true"><ChevronRight className="h-4 w-4" /></span>
            )}
          </nav>
        </div>

        <div>
          <dl className="grid gap-px overflow-hidden rounded-2xl border border-ink/8 bg-ink/8 sm:grid-cols-3">
            {cards.map((c) => (
              <div key={c.label} className="flex items-baseline justify-between bg-bone p-5 sm:block">
                <dt className="text-sm text-ink-500">{c.label}</dt>
                <dd className={`font-mono text-2xl font-medium tracking-tight sm:mt-2 ${c.cls}`}>{formatEuros(c.cents)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-ink-500">
            Reste = encaissé − dépensé. Vos cotisations URSSAF n&apos;en sont retirées que si vous les saisissez en dépense.
          </p>
        </div>

        <CashEntryForm today={today} />

        <section aria-labelledby="rows-title">
          <h2 id="rows-title" className="text-[15px] font-medium tracking-tight text-ink">Détail de {monthName(month).toLowerCase()}</h2>
          {rows.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-ink/10 p-8 text-center text-sm text-ink-500">Aucun mouvement ce mois-ci.</p>
          ) : (
            <ul className="mt-3 divide-y divide-ink/5 rounded-2xl border border-ink/10 bg-bone">
              {rows.map((m) => {
                const signed = m.kind === 'expense' ? -m.cents : m.cents;
                return (
                  <li key={m.key} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm text-ink">
                        {m.label}
                        {m.invoiceNumber && (
                          <Link href={`/admin/factures/${m.invoiceNumber}`} className="ml-2 font-mono text-xs text-ink-500 underline hover:text-ink">{m.invoiceNumber}</Link>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-500">{[formatDateFr(m.date), m.category, m.method].filter(Boolean).join(' · ')}</p>
                    </div>
                    <span className={`whitespace-nowrap font-mono text-sm ${signed > 0 ? 'text-emerald-600' : 'text-ink'}`}>
                      {signed > 0 ? '+' : ''}{formatEuros(signed)}
                    </span>
                    {m.entryId ? <DeleteEntryButton id={m.entryId} name={`${m.label}, ${formatEuros(m.cents)}`} /> : <span className="w-9" />}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="year-title">
          <h2 id="year-title" className="text-[15px] font-medium tracking-tight text-ink">Année {year}</h2>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-ink/10 bg-bone">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink/8 text-xs text-ink-500">
                  <th scope="col" className="px-1.5 py-3 text-left font-medium first:pl-3 last:pr-3 md:px-4 md:first:pl-4">Mois</th>
                  <th scope="col" className="px-1.5 py-3 text-right font-medium first:pl-3 last:pr-3 md:px-4 md:first:pl-4">Encaissé</th>
                  <th scope="col" className="px-1.5 py-3 text-right font-medium first:pl-3 last:pr-3 md:px-4 md:first:pl-4">Dépensé</th>
                  <th scope="col" className="px-1.5 py-3 text-right font-medium first:pl-3 last:pr-3 md:px-4 md:first:pl-4">Reste</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {[...months, year].map((period) => {
                  const t = period === year ? yearTotals : cashTotals(all, period);
                  const isYear = period === year;
                  return (
                    <tr key={period} className={isYear ? 'bg-mist/40 font-medium' : period === month ? 'bg-mist/20' : ''}>
                      <th scope="row" className="px-2 py-3 pl-3 text-left font-normal text-ink md:px-4">
                        {isYear ? <strong className="font-medium">Total</strong> : <Link href={`/admin/comptes?mois=${period}`} className="underline-offset-4 hover:underline">{monthName(period, false)}</Link>}
                      </th>
                      {[t.income, t.expense, t.left].map((cents, i) => (
                        <td key={i} className={`whitespace-nowrap px-1.5 py-3 text-right text-xs tabular-nums last:pr-3 md:px-4 md:font-mono md:text-sm ${i === 2 && cents < 0 ? 'text-red-700' : 'text-ink'}`}>{formatEuros(cents)}</td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
