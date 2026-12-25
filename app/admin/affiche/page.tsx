import Link from 'next/link';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { PrintButton } from '@/components/admin/PrintButton';
import { priceCatalogs } from '@/app/(public)/reparation/data';
import { TRAVEL_ZONES } from '@/lib/deplacement';
import { BUSINESS, FULL_ADDRESS, LEGAL } from '@/lib/site';
import { readPrices } from '@/lib/tarifs';

export const metadata = { title: 'Affiche horaires et tarifs — TOUBA TECH' };

/** Horaires, contact et prix à afficher à l'atelier (label QualiRépar, 6.1.6) : toujours ceux du site. */
export default async function PricePosterPage() {
  const catalogs = priceCatalogs(await readPrices());
  return (
    <>
      <div className="print:hidden">
        <AdminHeader />
      </div>
      <style>{'@page { size: A4; margin: 12mm; }'}</style>
      <div className="mx-auto max-w-5xl px-3 py-8 md:px-8 print:p-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 px-2 print:hidden">
          <p className="max-w-xl text-sm text-ink-500">
            À imprimer et à coller à l&apos;entrée de l&apos;atelier. Les prix sont ceux du site : réimprimez l&apos;affiche quand ils changent.{' '}
            <Link href="/admin/tarifs" className="text-ink underline underline-offset-4">Changer un prix ou ajouter un modèle</Link>
          </p>
          <PrintButton />
        </div>

        <article className="mx-auto max-w-[210mm] bg-white p-5 text-[15px] leading-snug text-graphite shadow-soft md:p-10 print:max-w-none print:p-0 print:shadow-none">
          <header className="border-b-4 border-ink pb-4">
            <p className="text-4xl font-semibold tracking-tight text-ink">
              TOUBA <span className="text-emerald">TECH</span>
            </p>
            <h1 className="mt-1 text-2xl font-medium text-ink">Réparation de téléphones</h1>
            <p className="mt-3 text-xl font-medium text-ink">Du lundi au samedi, {BUSINESS.hours.label}</p>
            <p className="mt-1 text-lg">
              {BUSINESS.telephoneDisplay} · {BUSINESS.email} · toubatech.eu
            </p>
          </header>

          {catalogs.map((catalog) => (
            <table key={catalog.title} className="mt-4 w-full border-collapse">
              <caption className="pb-1 text-left text-lg font-semibold text-ink">{catalog.title}</caption>
              <tbody>
                {catalog.items.map((item) => (
                  <tr key={item.service} className="border-t border-ink/15 align-top">
                    <th scope="row" className="py-1.5 pr-3 text-left font-medium">
                      {item.service}
                      {item.note && <span className="block text-[13px] font-normal sm:ml-3 sm:inline print:ml-3 print:inline">{item.note}</span>}
                    </th>
                    <td className="whitespace-nowrap py-1.5 text-right">
                      à partir de <strong className="text-lg leading-none text-ink">{item.price} €</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}

          <table className="mt-4 w-full border-collapse">
            <caption className="pb-1 text-left text-lg font-semibold text-ink">
              Chez vous : écran, batterie, connecteur de charge. Déplacement en plus
            </caption>
            <tbody>
              {TRAVEL_ZONES.map((zone) => (
                <tr key={zone.euros} className="border-t border-ink/15 align-top">
                  <th scope="row" className="py-1.5 pr-3 text-left font-normal">{zone.towns.join(', ')}</th>
                  <td className="whitespace-nowrap py-1.5 text-right">
                    <strong className="text-lg leading-none text-ink">{zone.euros} €</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <footer className="mt-4 border-t-4 border-ink pt-3">
            <p className="text-lg font-medium text-ink">Devis gratuit. Réparation garantie 12 mois, pièce et main-d&apos;œuvre.</p>
            <p className="mt-1 text-[13px]">
              Prix en euros, pièce et main-d&apos;œuvre comprises. Autre modèle, autre panne ou autre commune : sur devis. {LEGAL.vat}.{' '}
              {LEGAL.ownerWithStatus}, {FULL_ADDRESS}, SIRET {LEGAL.siret}.
            </p>
          </footer>
        </article>
      </div>
    </>
  );
}
