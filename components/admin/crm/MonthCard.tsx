import { Fragment } from 'react';
import Link from 'next/link';
import { formatEuros } from '@/lib/invoice';
import { SMIC_CENTS, type monthForecast } from '@/lib/crm';

/** Le mois en cours : ce qui reste vraiment, ce qui est prévu, et la distance au SMIC. */
export function MonthCard({ forecast: f, margin, month }: { forecast: ReturnType<typeof monthForecast>; margin: number; month: string }) {
  const gap = SMIC_CENTS - f.expectedLeft;
  // La jauge va jusqu'au SMIC, ou plus loin si la prévision le dépasse.
  const width = (cents: number) => `${Math.max(0, Math.min(100, (cents / Math.max(SMIC_CENTS, f.expectedLeft)) * 100))}%`;
  const tiles = [
    { label: 'Encaissé', cents: f.collected, note: 'ce mois-ci', href: '/admin/comptes' },
    { label: 'À encaisser', cents: f.owed, note: 'factures impayées', href: '/admin/factures' },
    { label: 'Accepté', cents: f.accepted.income, note: `${f.accepted.count} réparation${f.accepted.count > 1 ? 's' : ''} à finir`, href: '#demandes' },
    { label: 'Probable', cents: f.waiting.income, note: `${f.waiting.count} demande${f.waiting.count > 1 ? 's' : ''} en attente, comptée${f.waiting.count > 1 ? 's' : ''} à ${Math.round(f.rate * 100)} %`, href: '#demandes' },
  ];

  return (
    <section aria-labelledby="month-title" className="overflow-hidden rounded-2xl border border-ink/10 bg-bone">
      <div className="p-5 md:p-7">
        <h2 id="month-title" className="text-[15px] font-medium tracking-tight text-ink">{month}</h2>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <p className="text-sm text-ink-500">
            Il vous reste
            <strong className={`block text-4xl font-medium tracking-tight ${f.left < 0 ? 'text-red-700' : 'text-ink'}`}>{formatEuros(f.left)}</strong>
          </p>
          <p className="text-sm text-ink-500 sm:text-right">
            Prévu en fin de mois
            <strong className="block text-2xl font-medium tracking-tight text-emerald-600">{formatEuros(f.expectedLeft)}</strong>
          </p>
        </div>
        <div className="relative mt-5 h-3 overflow-hidden rounded-full bg-ink/8" aria-hidden="true">
          <span className="absolute inset-y-0 left-0 bg-emerald/35" style={{ width: width(f.expectedLeft) }} />
          <span className="absolute inset-y-0 left-0 bg-emerald" style={{ width: width(f.left) }} />
        </div>
        <p className="mt-3 text-[15px] leading-relaxed text-ink">
          {gap <= 0 ? (
            <>Vous dépassez le SMIC ({formatEuros(SMIC_CENTS)} net) de {formatEuros(-gap)}.</>
          ) : (
            <>
              Il manque {formatEuros(gap)} pour atteindre le SMIC ({formatEuros(SMIC_CENTS)} net)
              {margin > 0 && <>, soit <strong className="font-medium">{Math.ceil(gap / margin)} réparations de plus</strong></>}.{' '}
              <Link href="/admin/previsions" className="underline underline-offset-4">Comment y arriver</Link>
            </>
          )}
        </p>
        <p className="mt-1 text-xs text-ink-500">
          Encaissé {formatEuros(f.collected)}, moins {formatEuros(f.charges)} de cotisations estimées et {formatEuros(f.spent)} de dépenses.
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-px border-t border-ink/8 bg-ink/8 lg:grid-cols-4">
        {tiles.map((t) => (
          <li key={t.label} className="bg-bone">
            <Link href={t.href} className="block h-full p-4 transition-colors hover:bg-mist/40 md:p-5">
              <span className="text-sm text-ink-500">{t.label}</span>
              <strong className="mt-1 block text-xl font-medium tracking-tight text-ink">{formatEuros(t.cents)}</strong>
              <span className="mt-0.5 block text-xs text-ink-500">{t.note}</span>
            </Link>
          </li>
        ))}
      </ul>
      {f.uncosted.length > 0 && (
        <p className="border-t border-ink/8 px-5 py-3 text-sm text-red-700 md:px-7">
          {f.uncosted.length} demande{f.uncosted.length > 1 ? 's' : ''} sans coût de pièce, la prévision peut être trop haute. Notez-le
          dans la fiche (0 s&apos;il n&apos;y a pas de pièce) :{' '}
          {f.uncosted.map((r, i) => (
            <Fragment key={r.reference}>
              {i > 0 && ', '}
              <Link href={`/admin/${r.reference}#prix`} className="underline underline-offset-4">{r.full_name}</Link>
            </Fragment>
          ))}
          .
        </p>
      )}
      {f.unpriced > 0 && (
        <p className="border-t border-ink/8 px-5 py-3 text-xs text-ink-500 md:px-7">
          {f.unpriced} demande{f.unpriced > 1 ? 's' : ''} sans prix : notez-le dans la fiche pour la compter dans la prévision.
        </p>
      )}
    </section>
  );
}
