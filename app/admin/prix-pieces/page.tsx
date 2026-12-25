import Link from 'next/link';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { DeleteEntryButton } from '@/components/admin/comptes/DeleteEntryButton';
import { PartPriceForm } from '@/components/admin/crm/PartPriceForm';
import { ReadError } from '@/components/admin/crm/ReadError';
import { sitePrice } from '@/app/(public)/reparation/data';
import { leftCents, PART_LABELS, type PartPrice } from '@/lib/crm';
import { formatDateFr, formatEuros } from '@/lib/invoice';
import { getServerSupabase, readAll } from '@/lib/supabase';
import { readPrices } from '@/lib/tarifs';

export const metadata = { title: 'Prix des pièces — Admin TOUBA TECH' };

/** En dessous, la réparation ne paie pas votre temps. */
const LOW_MARGIN = 2500;

export default async function PartPricesPage() {
  const parts = await readAll<PartPrice>((from, to) =>
    getServerSupabase().from('part_prices').select('id, supplier, brand, model, problem, quality, price_cents, checked_on').order('id').range(from, to)
  ).catch((error) => console.error('[admin/prix-pieces] read failed:', error));
  if (!parts) return <ReadError title="Prix des pièces" />;
  const prices = await readPrices();

  const order = Object.keys(PART_LABELS);
  const models = new Map<string, PartPrice[]>();
  for (const p of parts) {
    const name = `${p.brand} ${p.model}`;
    models.set(name, [...(models.get(name) ?? []), p]);
  }
  const groups = Array.from(models)
    .sort(([a], [b]) => a.localeCompare(b, 'fr', { numeric: true }))
    .map(([name, list]) => [name, list.sort((a, b) => order.indexOf(a.problem) - order.indexOf(b.problem) || a.price_cents - b.price_cents)] as const);

  return (
    <>
      <AdminHeader />
      <div className="mx-auto max-w-6xl space-y-8 px-5 py-8 md:px-8 md:py-10">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-ink">Prix des pièces</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-500">
            Ce que vous payez chez vos fournisseurs. Tapez le prix TVA comprise, vous ne la récupérez pas : sur un compte pro
            affiché hors taxes, ajoutez 20 %. Ces prix servent à calculer vos marges et ne sont jamais montrés aux clients.
            Les prix que paient vos clients sont dans <Link href="/admin/tarifs" className="text-ink underline underline-offset-4">Tarifs</Link>.
          </p>
        </div>

        <section aria-labelledby="add-title" className="rounded-2xl border border-ink/10 bg-bone p-5 md:p-6">
          <h2 id="add-title" className="mb-3 text-[15px] font-medium tracking-tight text-ink">Ajouter un prix</h2>
          <PartPriceForm />
          <datalist id="suppliers">
            {['Pieces2Mobile', 'MobileSentrix', 'eBay'].map((name) => <option key={name} value={name} />)}
          </datalist>
        </section>

        {groups.map(([name, list]) => (
          <section key={name} aria-label={name}>
            <h2 className="text-[15px] font-medium tracking-tight text-ink">{name}</h2>
            <ul className="mt-2 divide-y divide-ink/8 rounded-2xl border border-ink/10 bg-bone">
              {list.map((p) => {
                const site = sitePrice(prices, p.brand, p.model, p.problem);
                const left = site === null ? null : leftCents(site * 100, p.price_cents);
                return (
                  <li key={p.id} className="px-4 py-3">
                    <div className="flex items-start gap-3">
                      <div className="grid min-w-0 flex-1 gap-1 sm:grid-cols-12 sm:gap-4">
                        <p className="text-sm text-ink sm:col-span-5">
                          {PART_LABELS[p.problem]} {p.quality && <span className="text-ink-500">· {p.quality}</span>}
                          <span className="block text-xs text-ink-500">{p.supplier}, relevé le {formatDateFr(p.checked_on)}</span>
                        </p>
                        <p className="text-sm text-ink sm:col-span-2">Pièce {formatEuros(p.price_cents)}</p>
                        <p className="text-sm text-ink-500 sm:col-span-2">{site === null ? 'Pas de prix sur le site' : `Client ${site} €`}</p>
                        <p className="text-sm sm:col-span-3">
                          {left !== null && (
                            <span className={left < LOW_MARGIN ? 'font-medium text-red-700' : 'text-emerald-600'}>
                              {left < 0 ? 'Vous perdez' : 'Il vous reste'} {formatEuros(Math.abs(left))}
                            </span>
                          )}
                        </p>
                      </div>
                      <DeleteEntryButton url={`/api/admin/part-prices/${p.id}`} name={`${PART_LABELS[p.problem]} ${name}, ${formatEuros(p.price_cents)}`} />
                    </div>
                    <details className="mt-1">
                      <summary className="w-fit cursor-pointer py-1 text-xs text-ink-500 underline underline-offset-4 hover:text-ink">Modifier</summary>
                      <div className="pb-2 pt-3">
                        <PartPriceForm part={p} />
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {groups.length === 0 && <p className="rounded-2xl border border-ink/10 p-8 text-center text-sm text-ink-500">Aucun prix pour le moment.</p>}
        <p className="text-xs text-ink-500">Il vous reste = prix du client, moins les cotisations (21,98 %) et la pièce. Votre temps et les frais de port ne sont pas comptés.</p>
      </div>
    </>
  );
}
