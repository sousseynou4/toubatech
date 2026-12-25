import Link from 'next/link';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { DeleteEntryButton } from '@/components/admin/comptes/DeleteEntryButton';
import { ModelPriceForm } from '@/components/admin/crm/ModelPriceForm';
import { ReadError } from '@/components/admin/crm/ReadError';
import { TravelForm } from '@/components/admin/crm/TravelForm';
import { PRICED_REPAIRS, RANGES, sitePrice } from '@/app/(public)/reparation/data';
import { travelCents, travelFacts, type TravelZone } from '@/lib/deplacement';
import { readPriceRows, readZoneRow, type PriceRow } from '@/lib/tarifs';

export const metadata = { title: 'Tarifs — Admin TOUBA TECH' };

/** Prix dits dans la publicité « Chez vous », vidéo et texte (campagne de janvier 2027). À changer avec elle. */
const AD = { brand: 'Apple', model: 'iPhone 13', problem: 'ecran', price: 129, town: 'Lanester', travel: 10, range: '10\u00a0à\u00a040\u00a0€' };

export default async function PricesPage() {
  const failed = (error: unknown) => console.error('[admin/tarifs] read failed:', error);
  const [rows, zones] = await Promise.all([readPriceRows().catch(failed), readZoneRow().catch(failed)]);
  if (!rows) return <ReadError title="Vos tarifs" sql="migration-tarifs.sql" />;

  const adIsRight =
    sitePrice(rows, AD.brand, AD.model, AD.problem) === AD.price &&
    (!zones || (travelCents(zones, AD.town) === AD.travel * 100 && travelFacts(zones).range === AD.range));

  return (
    <>
      <AdminHeader />
      <div className="mx-auto max-w-4xl space-y-8 px-5 py-8 md:px-8 md:py-10">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-ink">Vos tarifs</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-500">
            Ce que paient vos clients, pièce et main-d&apos;œuvre comprises. Un changement est aussitôt en ligne : site, réservation à
            domicile, <Link href="/admin/affiche" className="text-ink underline underline-offset-4">affiche</Link> et prix proposés
            dans vos demandes. Une case vide veut dire « sur devis ».
          </p>
        </div>

        {!adIsRight && (
          <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Votre publicité annonce l&apos;écran d&apos;{AD.model} à {AD.price}&nbsp;€, {AD.travel}&nbsp;€ de déplacement à {AD.town},
            et de {AD.range} selon la commune. Remettez ces prix, ou arrêtez cette publicité.
          </p>
        )}

        <TravelFees zones={zones} />

        <section aria-labelledby="add-title" className="rounded-2xl border border-ink/10 bg-bone p-5 md:p-6">
          <h2 id="add-title" className="mb-3 text-[15px] font-medium tracking-tight text-ink">Ajouter un modèle</h2>
          <ModelPriceForm />
        </section>

        {Array.from(new Set(rows.map((r) => r.brand)), (brand) => {
          const own = rows.filter((r) => r.brand === brand);
          const priced = own.filter((r) => Object.keys(r.prices).length > 0);
          const missing = own.filter((r) => !priced.includes(r));
          return (
            <section key={brand} aria-label={brand}>
              <h2 className="text-[15px] font-medium tracking-tight text-ink">{[brand, RANGES[brand]].filter(Boolean).join(' ')}</h2>
              <ModelList rows={priced} />
              {missing.length > 0 && (
                <details className="mt-3" open={!priced.length}>
                  <summary className="w-fit cursor-pointer py-2.5 text-sm text-ink underline underline-offset-4">
                    {missing.length} {missing.length > 1 ? 'modèles sans prix' : 'modèle sans prix'}
                  </summary>
                  <ModelList rows={missing} />
                </details>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

function TravelFees({ zones }: { zones: TravelZone[] | void }) {
  return (
    <section aria-labelledby="travel-title">
      <h2 id="travel-title" className="text-[15px] font-medium tracking-tight text-ink">Frais de déplacement</h2>
      <p className="mt-1 text-sm text-ink-500">Ils s&apos;ajoutent au prix de la réparation. Une commune absente de la liste est «&nbsp;sur devis&nbsp;».</p>
      {zones ? (
        <details className="group mt-2 rounded-2xl border border-ink/10 bg-bone">
          <summary className="flex cursor-pointer list-none items-center gap-4 px-4 py-3 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 space-y-1 group-open:hidden">
              {zones.map((zone) => (
                <span key={zone.euros} className="block text-sm text-ink-500">
                  <span className="font-medium text-ink">{zone.euros}&nbsp;€</span> {zone.towns.join(', ')}
                </span>
              ))}
            </span>
            <span className="ml-auto text-xs text-ink-500 underline underline-offset-4">
              <span className="group-open:hidden">Modifier</span>
              <span className="hidden group-open:inline">Fermer</span>
            </span>
          </summary>
          <div className="border-t border-ink/8 px-4 py-4">
            {/* key : après l'enregistrement, les cases reprennent la liste telle qu'elle est rangée en base. */}
            <TravelForm key={JSON.stringify(zones)} zones={zones} />
          </div>
        </details>
      ) : (
        <p role="alert" className="mt-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Impossible de lire ces frais. Rechargez la page. Si le message reste, exécutez supabase/migration-deplacement.sql dans
          Supabase › SQL Editor. En attendant, le site garde ses frais actuels.
        </p>
      )}
    </section>
  );
}

function ModelList({ rows }: { rows: PriceRow[] }) {
  if (!rows.length) return null;
  return (
    <ul className="mt-2 divide-y divide-ink/8 rounded-2xl border border-ink/10 bg-bone">
      {rows.map((row) => (
        <li key={row.id}>
          <details>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-ink">{row.model || 'Autres modèles, prix de départ'}</span>
                <span className="block text-sm text-ink-500 first-letter:uppercase">
                  {Object.entries(PRICED_REPAIRS)
                    .filter(([problem]) => row.prices[problem])
                    .map(([problem, name]) => `${name.replace('Remplacement ', '').toLowerCase()} ${row.prices[problem]}\u00a0€`)
                    .join(' · ') || 'Sur devis'}
                </span>
              </span>
              <span className="text-xs text-ink-500 underline underline-offset-4">Modifier</span>
            </summary>
            <div className="border-t border-ink/8 px-4 py-4">
              <ModelPriceForm row={row} />
              {row.model && (
                <p className="mt-2 flex items-center text-xs text-ink-500">
                  <DeleteEntryButton url={`/api/admin/tarifs/${row.id}`} name={row.model} /> Retirer ce modèle de la liste
                </p>
              )}
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
