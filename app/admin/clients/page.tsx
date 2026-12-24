import Link from 'next/link';
import { Phone } from 'lucide-react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { ReadError } from '@/components/admin/crm/ReadError';
import { groupClients } from '@/lib/crm';
import { readCrm } from '@/lib/crm-data';
import { formatEuros, todayParis } from '@/lib/invoice';
import { STATUS_LABELS } from '@/lib/labels';

export const metadata = { title: 'Clients — Admin TOUBA TECH' };

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default async function ClientsPage({ searchParams }: { searchParams: { q?: string } }) {
  const crm = await readCrm().catch((error) => console.error('[admin/clients] read failed:', error));
  if (!crm) return <ReadError title="Clients" />;

  const q = (searchParams.q ?? '').trim();
  const byReference = new Map(crm.requests.map((r) => [r.reference, r]));
  const all = groupClients(crm.requests, crm.invoices, todayParis());
  const digits = q.replace(/\D/g, '');
  const clients = all.filter((c) => {
    const models = c.references.map((ref) => byReference.get(ref)?.model ?? '');
    return plain([c.name, c.email, c.city, ...models, ...c.references, ...c.invoices].join(' ')).includes(plain(q))
      || (digits.length >= 4 && c.phone.replace(/\D/g, '').includes(digits));
  });

  return (
    <>
      <AdminHeader />
      <div className="mx-auto max-w-6xl space-y-6 px-5 py-8 md:px-8 md:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-medium tracking-tight text-ink">Clients ({all.length})</h1>
          <form className="flex w-full gap-2 sm:w-auto" role="search">
            <input
              type="search"
              name="q"
              defaultValue={q}
              aria-label="Chercher un client"
              placeholder="Nom, téléphone, ville"
              className="min-w-0 flex-1 rounded-full border border-ink/20 bg-bone px-4 py-2.5 text-base text-ink placeholder:text-ink-300 sm:w-80 sm:text-sm"
            />
            <button type="submit" className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-bone transition-colors hover:bg-ink-700">Chercher</button>
          </form>
        </div>

        {clients.length === 0 ? (
          <p className="rounded-2xl border border-ink/10 p-8 text-center text-sm text-ink-500">
            {q ? `Aucun client pour « ${q} ».` : 'Aucun client pour le moment.'}
          </p>
        ) : (
          <ul className="divide-y divide-ink/8 rounded-2xl border border-ink/10 bg-bone">
            {clients.map((c, i) => (
              <li key={c.references[0] ?? c.invoices[0] ?? i} className="grid gap-3 px-5 py-4 md:grid-cols-12 md:gap-4">
                <div className="min-w-0 md:col-span-4">
                  <p className="break-words font-medium text-ink">{c.name}</p>
                  <p className="break-words text-xs text-ink-500">{[c.city, c.email].filter(Boolean).join(' · ')}</p>
                  {c.phone && (
                    <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="mt-1 inline-flex items-center gap-1.5 py-1 text-sm text-ink underline underline-offset-4">
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" /> {c.phone}
                    </a>
                  )}
                </div>
                <ul className="space-y-1 text-sm md:col-span-5">
                  {c.references.map((ref) => {
                    const r = byReference.get(ref)!;
                    return (
                      <li key={ref}>
                        <Link href={`/admin/${ref}`} className="text-ink underline-offset-4 hover:underline">
                          {r.brand} {r.model} <span className="text-ink-500">· {STATUS_LABELS[r.status]}</span>
                        </Link>
                      </li>
                    );
                  })}
                  {c.invoices.map((number) => (
                    <li key={number}>
                      <Link href={`/admin/factures/${number}`} className="text-ink-500 underline-offset-4 hover:underline">Facture {number}</Link>
                    </li>
                  ))}
                </ul>
                <div className="text-sm md:col-span-3 md:text-right">
                  <p className="text-ink">{c.billed > 0 ? `${formatEuros(c.billed)} facturés` : 'Rien facturé'}</p>
                  {c.owed > 0 && <p className="font-medium text-red-700">Vous doit {formatEuros(c.owed)}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
