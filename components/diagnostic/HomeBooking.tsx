'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { sitePrice, type ModelPrices } from '@/app/(public)/reparation/data';
import { buttonClass } from '@/components/ui/Button';
import { HOME_DELAY, HOME_PROBLEMS, nextVisit, travelCents, type TravelZone } from '@/lib/deplacement';
import { DiagnosticForm, type HomeChoice } from './DiagnosticForm';
import { TownOptions } from './TownField';
import { COLORS, PROBLEM_OPTIONS } from './types';

const OTHER_MODEL = 'Autre modèle';

const field =
  'mt-1.5 w-full rounded-xl border border-ink/20 bg-bone px-3 py-3 text-base text-ink placeholder:text-ink-300 focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10';
const label = 'block min-w-0 text-sm font-medium text-ink';

/** Prix total à domicile, déplacement compris, avant de donner ses coordonnées. Le formulaire prend ensuite sa place. */
export function HomeBooking({ prices, zones }: { prices: ModelPrices[]; zones: TravelZone[] }) {
  const [model, setModel] = useState('');
  const [problem, setProblem] = useState('');
  const [town, setTown] = useState('');
  const [when, setWhen] = useState(HOME_DELAY);
  const [choice, setChoice] = useState<HomeChoice | null>(null);

  // Après l'affichage : la page est construite à l'avance, l'heure de la visite n'est connue qu'ici.
  useEffect(() => setWhen(nextVisit(new Date())), []);

  if (choice) return <DiagnosticForm home={choice} zones={zones} />;

  const models = prices.filter((m) => m.model);
  const known = models.find((m) => m.model === model);
  const pool = known ? [known] : model ? [] : models;
  const amounts = pool.flatMap((m) => (problem ? [problem] : HOME_PROBLEMS).map((p) => sitePrice(prices, m.brand, m.model, p) ?? Infinity));
  const repair = Math.min(...amounts); // Infinity : prix pas affiché pour ce choix
  const exactRepair = Boolean(known?.prices[problem]);
  const travel = town ? travelCents(zones, town) : zones[0].euros * 100;
  const total = travel === null ? Infinity : repair + travel / 100;
  const euros = (amount: number, exact: boolean) => (amount === Infinity ? 'avant la visite' : `${exact ? '' : 'dès '}${amount} €`);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const color = String(new FormData(event.currentTarget).get('color'));
    setChoice({ brand: known?.brand, model: known?.model, color, problem, town });
  }

  return (
    <form onSubmit={submit} className="overflow-hidden rounded-3xl border border-ink/10 bg-bone shadow-lift">
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 p-5 md:p-7">
        <label className={label}>
          Votre téléphone
          <select required value={model} onChange={(e) => setModel(e.target.value)} className={field}>
            <option value="" disabled>
              Choisissez…
            </option>
            {Array.from(new Set(models.map((m) => m.brand)), (brand) => (
              <optgroup key={brand} label={brand}>
                {models.filter((m) => m.brand === brand).map((m) => (
                  <option key={m.model}>{m.model}</option>
                ))}
              </optgroup>
            ))}
            <option>{OTHER_MODEL}</option>
          </select>
        </label>
        <label className={label}>
          Couleur
          <input name="color" required maxLength={40} autoComplete="off" list="home-colors" placeholder="Noir, bleu…" className={field} />
          <datalist id="home-colors">
            {COLORS.map((color) => (
              <option key={color} value={color} />
            ))}
          </datalist>
        </label>
        <label className={label}>
          Panne
          <select required value={problem} onChange={(e) => setProblem(e.target.value)} className={field}>
            <option value="" disabled>
              Choisissez…
            </option>
            {PROBLEM_OPTIONS.filter((p) => HOME_PROBLEMS.includes(p.key)).map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          Votre commune
          <select required value={town} onChange={(e) => setTown(e.target.value)} className={field}>
            <TownOptions zones={zones} />
          </select>
        </label>
      </div>

      <div className="bg-ink p-5 text-bone md:p-7">
        <dl className="space-y-1.5 text-[15px] text-bone/80">
          <div className="flex justify-between gap-4">
            <dt>Réparation, pièce comprise</dt>
            <dd className="whitespace-nowrap">{euros(repair, exactRepair)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>Déplacement</dt>
            <dd className="whitespace-nowrap">{travel === null ? 'avant la visite' : euros(travel / 100, Boolean(town))}</dd>
          </div>
          <div aria-live="polite" className="flex items-baseline justify-between gap-4 pt-2 text-bone">
            <dt className="text-[17px] font-medium">Total</dt>
            <dd className={total === Infinity ? 'text-right text-[17px] font-medium' : 'whitespace-nowrap text-4xl font-medium tracking-tight'}>
              {total === Infinity ? 'Prix donné avant la visite' : euros(total, exactRepair && Boolean(town))}
            </dd>
          </div>
        </dl>
        <button type="submit" className={buttonClass('emerald', 'lg', 'mt-5 w-full')}>
          Faire venir le technicien
        </button>
        <p className="mt-3 text-center text-sm text-bone/80">
          Visite possible <strong className="font-medium text-bone">{when}</strong>, dès que vous acceptez le prix.
        </p>
      </div>
    </form>
  );
}
