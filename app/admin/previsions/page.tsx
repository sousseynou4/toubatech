import Link from 'next/link';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { ReadError } from '@/components/admin/crm/ReadError';
import { monthName } from '@/lib/comptes';
import { adPlan, adResults, averageRepair, leftCents, monthForecast, monthlyCosts, recentRepairs, scenario, SMIC_CENTS, vatPlan } from '@/lib/crm';
import { readCrm } from '@/lib/crm-data';
import { centsToInput, eurosToCents, formatEuros, todayParis } from '@/lib/invoice';

export const metadata = { title: 'Prévisions — Admin TOUBA TECH' };

/** Valeurs de départ, modifiables sur la page, en attendant assez de dossiers dans l'admin. */
const USUAL_REPAIRS = 15;
const USUAL_CLIENT_COST = 1500;

/** Nombre tapé dans l'adresse de la page ; valeur habituelle s'il manque ou s'il est illisible. */
function read(value: string | undefined, usual: number): number {
  const cents = value?.trim() ? eurosToCents(value) : NaN;
  return cents >= 0 && cents <= 100_000_00 ? cents : usual;
}

const card = 'rounded-2xl border border-ink/10 bg-bone';
const cell = 'px-3 py-3 text-right tabular-nums first:text-left md:px-5';

export default async function ForecastPage({ searchParams }: { searchParams: { objectif?: string; reparations?: string; client?: string; frais?: string } }) {
  const crm = await readCrm().catch((error) => console.error('[admin/previsions] read failed:', error));
  if (!crm) return <ReadError title="Prévisions" />;

  const today = todayParis();
  const f = monthForecast(crm, today);
  const ads = adResults(crm.requests, crm.movements);
  const average = averageRepair(crm.requests, crm.parts, crm.prices);
  const margin = leftCents(average.price, average.part);
  const recent = recentRepairs(crm.requests);

  const target = read(searchParams.objectif, SMIC_CENTS);
  const repairs = Math.round(read(searchParams.reparations, Math.max(recent, recent < 10 ? USUAL_REPAIRS : 0) * 100) / 100);
  const clientCost = read(searchParams.client, ads.clientCost ?? USUAL_CLIENT_COST);
  const fixed = read(searchParams.frais, monthlyCosts(crm.movements));

  const goal = { target, fixed, margin, repairs, clientCost };
  const plan = adPlan(goal);
  const withVat = plan && vatPlan(goal, plan.needed, average.price);
  const dearer = adPlan({ ...goal, margin: leftCents(average.price + 1000, average.part) });
  const months = [scenario(repairs, 0, average, fixed), ...(plan?.missing ? [scenario(plan.needed, plan.budget, average, fixed)] : [])];
  const costs = Array.from(new Set([1000, 1500, 2000, 2500, 3000, clientCost])).sort((a, b) => a - b);

  const field = 'mt-1 block w-full rounded-lg border border-ink/20 bg-bone px-3 py-2.5 text-base text-ink sm:text-sm';
  const label = 'text-xs text-ink-500';
  const monthRows: [string, number | null, number][] = [
    ['Déjà encaissé', f.collected, leftCents(f.collected)],
    ['Factures à encaisser', f.owed, leftCents(f.owed)],
    [`Réparations acceptées (${f.accepted.count})`, f.accepted.income, f.accepted.left],
    [`Demandes en attente (${f.waiting.count}), comptées à ${Math.round(f.rate * 100)} %`, f.waiting.income, f.waiting.left],
    ['Dépenses du mois', null, -f.spent],
  ];
  const goalRows: [string, (m: (typeof months)[number]) => string][] = [
    ['Réparations', (m) => String(m.repairs)],
    ["Chiffre d'affaires", (m) => formatEuros(m.income)],
    ['Cotisations', (m) => formatEuros(-m.charges)],
    ['Pièces', (m) => formatEuros(-m.parts)],
    ['Publicité', (m) => formatEuros(-m.ads)],
    ['Frais fixes', (m) => formatEuros(-m.fixed)],
  ];

  return (
    <>
      <AdminHeader />
      <div className="mx-auto max-w-5xl space-y-10 px-5 py-8 md:px-8 md:py-10">
        <h1 className="text-2xl font-medium tracking-tight text-ink">Prévisions</h1>

        <section aria-labelledby="month-title">
          <h2 id="month-title" className="text-lg font-medium tracking-tight text-ink">{monthName(today.slice(0, 7))}</h2>
          <div className={`mt-3 overflow-x-auto ${card}`}>
            <table className="w-full text-sm text-ink">
              <thead className="border-b border-ink/8 text-xs text-ink-500">
                <tr>
                  <th scope="col" className={`${cell} font-normal`}><span className="sr-only">Ligne</span></th>
                  <th scope="col" className={`${cell} font-normal`}>Chiffre d&apos;affaires</th>
                  <th scope="col" className={`${cell} font-normal`}>Il vous reste</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8">
                {monthRows.map(([name, income, left]) => (
                  <tr key={name}>
                    <th scope="row" className={`${cell} font-normal`}>{name}</th>
                    <td className={cell}>{income === null ? '' : formatEuros(income)}</td>
                    <td className={cell}>{formatEuros(left)}</td>
                  </tr>
                ))}
                <tr className="bg-mist/40 font-medium">
                  <th scope="row" className={`${cell} font-medium`}>Prévu en fin de mois</th>
                  <td className={cell}>{formatEuros(f.income)}</td>
                  <td className={cell}>{formatEuros(f.expectedLeft)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-ink-500">
            Il vous reste : après les cotisations (21,98 %) et l&apos;achat des pièces.{' '}
            {f.measured ? 'Les demandes en attente suivent votre taux de réussite réel.' : 'Une demande en attente sur deux est comptée, en attendant 10 demandes terminées.'}
          </p>
        </section>

        <section aria-labelledby="goal-title" id="objectif" className="scroll-mt-32">
          <h2 id="goal-title" className="text-lg font-medium tracking-tight text-ink">Votre budget pub pour dépasser le SMIC</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-500">
            Une réparation moyenne : {formatEuros(average.price)} payés par le client, moins {formatEuros(average.price - leftCents(average.price))} de
            cotisations et {formatEuros(average.part)} de pièce. <strong className="font-medium text-ink">Il vous reste {formatEuros(margin)}.</strong>{' '}
            {average.measured
              ? `Calculé sur vos ${average.count} dernières réparations chiffrées.`
              : <>Estimation : vos prix du site et les <Link href="/admin/prix-pieces" className="underline underline-offset-4">pièces relevées</Link>, sur {average.count} réparations courantes.</>}
          </p>

          <form action="/admin/previsions#objectif" className={`mt-4 p-5 md:p-6 ${card}`}>
            <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-4">
              <label className={label}>Revenu voulu par mois (€)<input name="objectif" inputMode="decimal" defaultValue={centsToInput(target)} className={field} /></label>
              <label className={label}>Réparations par mois sans pub<input name="reparations" inputMode="numeric" defaultValue={repairs} className={field} /></label>
              <label className={label}>Coût d&apos;un client par la pub (€)<input name="client" inputMode="decimal" defaultValue={centsToInput(clientCost)} className={field} /></label>
              <label className={label}>Frais fixes par mois (€)<input name="frais" inputMode="decimal" defaultValue={centsToInput(fixed)} className={field} /></label>
            </div>
            <button type="submit" className="mt-4 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-bone transition-colors hover:bg-ink-700">Calculer</button>
          </form>

          <div className={`mt-4 ${card}`}>
            <div className="p-5 md:p-7">
              {!plan ? (
                <p className="text-[15px] leading-relaxed text-ink">
                  Aucun budget ne suffit : à {formatEuros(clientCost)} par client, la pub coûte autant que ce que la réparation vous laisse.
                  Il faut un client moins cher, ou une réparation qui rapporte plus.
                </p>
              ) : plan.missing === 0 ? (
                <p className="text-[15px] leading-relaxed text-ink">
                  Vous y êtes déjà sans publicité : {plan.needed} réparations par mois suffisent.
                </p>
              ) : (
                <>
                  <p className="text-sm text-ink-500">
                    Budget pub, TVA comprise
                    <strong className="block text-4xl font-medium tracking-tight text-ink">{formatEuros(plan.budget)} <span className="text-xl">par mois</span></strong>
                  </p>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink">
                    Il faut {plan.needed} réparations par mois : les {repairs} que vous faites déjà et {plan.missing} venues de la pub.
                  </p>
                  {dearer && plan.needed > dearer.needed && (
                    <p className="mt-2 text-sm leading-relaxed text-ink-500">
                      Avec 10 € de plus par réparation : {dearer.needed} réparations et {formatEuros(dearer.budget)} de pub suffisent.
                    </p>
                  )}
                </>
              )}
            </div>
            <div className="overflow-x-auto border-t border-ink/8">
              <table className="w-full text-sm text-ink">
                <thead className="border-b border-ink/8 text-xs text-ink-500">
                  <tr>
                    <th scope="col" className={`${cell} font-normal`}>Par mois</th>
                    <th scope="col" className={`${cell} font-normal`}>Sans pub</th>
                    {months.length > 1 && <th scope="col" className={`${cell} font-normal`}>Avec la pub</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/8">
                  {goalRows.map(([name, value]) => (
                    <tr key={name}>
                      <th scope="row" className={`${cell} font-normal`}>{name}</th>
                      {months.map((m, i) => <td key={i} className={cell}>{value(m)}</td>)}
                    </tr>
                  ))}
                  <tr className="bg-mist/40 font-medium">
                    <th scope="row" className={`${cell} font-medium`}>Il vous reste</th>
                    {months.map((m, i) => <td key={i} className={`${cell} ${m.left >= target ? 'text-emerald-600' : ''}`}>{formatEuros(m.left)}</td>)}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {plan && withVat !== undefined && (
            <p role="note" className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 text-sm leading-relaxed text-ink md:p-5">
              <strong className="font-medium">Attention à la TVA.</strong> À ce rythme, vous encaissez {formatEuros(plan.needed * average.price * 12)} par
              an. Au-delà de 41 250 € dans l&apos;année, vous devez facturer la TVA : le client paie le même prix et vous en reversez une partie.{' '}
              {withVat
                ? <>Il faut alors {withVat.needed} réparations et {formatEuros(withVat.budget)} de pub par mois pour le même revenu.</>
                : <>À ce coût par client, la pub ne suffit plus : il faut une réparation qui rapporte plus.</>}
            </p>
          )}

          <h3 className="mt-6 text-[15px] font-medium tracking-tight text-ink">Si un client de la pub vous coûte…</h3>
          <div className={`mt-2 overflow-x-auto ${card}`}>
            <table className="w-full text-sm text-ink">
              <thead className="border-b border-ink/8 text-xs text-ink-500">
                <tr>
                  <th scope="col" className={`${cell} font-normal`}>Par client</th>
                  <th scope="col" className={`${cell} font-normal`}>Réparations par mois</th>
                  <th scope="col" className={`${cell} font-normal`}>Budget pub par mois</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8">
                {costs.map((cost) => {
                  const p = adPlan({ ...goal, clientCost: cost });
                  return (
                    <tr key={cost} className={cost === clientCost ? 'bg-mist/40 font-medium' : ''}>
                      <th scope="row" className={`${cell} ${cost === clientCost ? 'font-medium' : 'font-normal'}`}>{formatEuros(cost)}</th>
                      <td className={cell}>{p ? p.needed : 'Impossible'}</td>
                      <td className={cell}>{p ? formatEuros(p.budget) : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="ads-title">
          <h2 id="ads-title" className="text-lg font-medium tracking-tight text-ink">Résultat réel de la pub, 30 derniers jours</h2>
          <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ink/8 bg-ink/8 lg:grid-cols-4">
            {[
              ['Dépensé', formatEuros(ads.spent)],
              ['Demandes reçues', String(ads.asked)],
              ['Clients gagnés', String(ads.clients)],
              ["Coût réel d'un client", ads.clientCost === null ? 'Pas encore connu' : formatEuros(ads.clientCost)],
            ].map(([name, value]) => (
              <div key={name} className="bg-bone p-4 md:p-5">
                <dt className="text-sm text-ink-500">{name}</dt>
                <dd className="mt-1 text-xl font-medium tracking-tight text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-ink-500">
            Notez chaque dépense de pub, TVA comprise, dans <Link href="/admin/comptes" className="underline underline-offset-4">Comptes</Link>, catégorie « Publicité ». Les
            demandes venues de vos publicités sont reconnues automatiquement. Au-dessus de {formatEuros(margin)} par client, la pub vous fait perdre de l&apos;argent : arrêtez-la.
          </p>
        </section>
      </div>
    </>
  );
}
