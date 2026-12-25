'use client';

import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Gamepad2,
  HelpCircle,
  Laptop,
  Loader2,
  Phone,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { HOME_DELAY, HOME_PROBLEMS, nextVisit, type TravelZone } from '@/lib/deplacement';
import { PICKUP_DESCRIPTIONS } from '@/lib/labels';
import { visitOrigin } from '@/lib/origin';
import { BUSINESS } from '@/lib/site';
import { cn } from '@/lib/utils';
import { TownField } from './TownField';
import {
  BRAND_CATALOG,
  COLORS,
  DEVICE_OPTIONS,
  INCIDENT_OPTIONS,
  PICKUP_OPTIONS,
  PROBLEM_OPTIONS,
  type DeviceType,
} from './types';

const DEVICE_ICONS: Record<DeviceType, typeof Smartphone> = {
  smartphone: Smartphone,
  tablette: Tablet,
  'pc-portable': Laptop,
  console: Gamepad2,
  autre: HelpCircle,
};

const ERRORS = {
  invalid: 'Un champ n’est pas valide. Vérifiez le modèle, votre email et votre téléphone.',
  failed: 'Votre demande n’est pas partie. Réessayez dans un instant ou appelez-nous.',
};

// 16 px minimum dans les champs : en dessous, l'iPhone zoome sur la page.
const inputClass =
  'mt-2 w-full rounded-xl border border-ink/20 bg-bone px-4 py-3 text-base text-ink placeholder:text-ink-300 focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10';

export interface HomeChoice {
  brand?: string;
  model?: string;
  color: string;
  problem: string;
  town: string;
}

const recapOf = (brand: unknown, model: unknown, problems: unknown[]) =>
  [
    `${brand === 'Autre' ? '' : `${brand} `}${model}`,
    ...PROBLEM_OPTIONS.filter((option) => problems.includes(option.key)).map((option) => option.label),
  ].join(' · ');

/**
 * Demande de prix en deux étapes. Les deux restent dans la page : revenir en arrière ne perd rien.
 * L'étape 2 est désactivée tant qu'elle est cachée, sinon ses champs vides bloqueraient l'étape 1.
 * `home` : choix déjà faits dans le calculateur « à domicile ». Si le modèle est connu, il ne reste que les coordonnées.
 */
export function DiagnosticForm({ home, zones }: { home?: HomeChoice; zones: TravelZone[] }) {
  const [step, setStep] = useState<1 | 2>(home?.model ? 2 : 1);
  const [device, setDevice] = useState<DeviceType>('smartphone');
  const [pickup, setPickup] = useState(home ? 'domicile' : '');
  const [homePossible, setHomePossible] = useState(true);
  const [recap, setRecap] = useState(home ? recapOf(home.brand, home.model, [home.problem]) : '');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<keyof typeof ERRORS | null>(null);
  const [sent, setSent] = useState<{ reference: string; emailSent: boolean } | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (home) titleRef.current?.focus();
  }, [home]);

  const goTo = (next: 1 | 2) => {
    flushSync(() => setStep(next));
    titleRef.current?.focus();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const problems = values.getAll('problems');
    form
      .querySelector<HTMLInputElement>('input[name="problems"]')
      ?.setCustomValidity(problems.length ? '' : 'Choisissez au moins une panne.');
    if (!form.reportValidity()) return;

    if (step === 1) {
      const possible = device === 'smartphone' && problems.every((key) => HOME_PROBLEMS.includes(String(key)));
      setHomePossible(possible);
      if (!possible && pickup === 'domicile') setPickup('siege');
      setRecap(recapOf(values.get('brand'), values.get('model'), problems));
      goTo(2);
      return;
    }

    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/diagnostic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...Object.fromEntries(values),
          problems,
          consent: values.has('consent'),
          source: visitOrigin(),
        }),
      });
      if (res.ok) setSent(await res.json());
      else setError(res.status === 400 ? 'invalid' : 'failed');
    } catch {
      setError('failed');
    }
    setSending(false);
  };

  if (sent) return <SuccessScreen {...sent} atHome={pickup === 'domicile'} />;

  return (
    <form
      onSubmit={submit}
      noValidate
      className="overflow-hidden rounded-3xl border border-ink/10 bg-bone shadow-soft"
    >
      <div className="h-1 bg-ink/8" aria-hidden="true">
        <div className={cn('h-full bg-emerald transition-all duration-500', step === 1 ? 'w-1/2' : 'w-full')} />
      </div>

      <div className="px-5 py-7 md:px-12 md:py-11">
        <p className="font-mono text-[11px] tracking-[0.2em] text-emerald-600 uppercase">Étape {step} sur 2</p>
        <h2 ref={titleRef} tabIndex={-1} className="mt-2 text-h1 text-ink outline-none">
          {step === 1 ? 'Quelle est la panne\u00a0?' : home ? 'Qui devons-nous contacter\u00a0?' : 'Où envoyer le prix\u00a0?'}
        </h2>

        <div hidden={step !== 1} className="mt-7 space-y-7">
          <Choices legend="Votre appareil">
            {DEVICE_OPTIONS.map(({ key, label }) => {
              const Icon = DEVICE_ICONS[key];
              return (
                <Choice
                  key={key}
                  type="radio"
                  name="device"
                  value={key}
                  checked={device === key}
                  onChange={() => setDevice(key)}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                  {label}
                </Choice>
              );
            })}
          </Choices>

          <Choices legend="Marque">
            {BRAND_CATALOG[device].map((brand, _, brands) => (
              <Choice
                key={`${device}-${brand}`}
                type="radio"
                name="brand"
                value={brand}
                defaultChecked={brands.length === 1 || brand === home?.brand}
                required
              >
                {brand}
              </Choice>
            ))}
          </Choices>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="block text-sm font-medium text-ink">
              Modèle
              <input
                name="model"
                defaultValue={home?.model}
                required
                maxLength={120}
                autoComplete="off"
                placeholder="iPhone 13, Galaxy A54… ou « je ne sais pas »"
                className={inputClass}
              />
            </label>
            {/* Vitres arrière, connecteurs et écrans avec châssis se commandent par couleur. */}
            {(device === 'smartphone' || device === 'tablette') && (
              <label className="block text-sm font-medium text-ink">
                Couleur <span className="font-normal text-ink-400">(pour prévoir la bonne pièce)</span>
                <input
                  name="color"
                  defaultValue={home?.color}
                  required
                  maxLength={40}
                  autoComplete="off"
                  list="colors"
                  placeholder="Noir, bleu, or…"
                  className={inputClass}
                />
                <datalist id="colors">
                  {COLORS.map((color) => (
                    <option key={color} value={color} />
                  ))}
                </datalist>
              </label>
            )}
          </div>

          <Choices legend="Panne" hint="plusieurs choix possibles">
            {PROBLEM_OPTIONS.map(({ key, label }) => (
              <Choice key={key} type="checkbox" name="problems" value={key} defaultChecked={key === home?.problem}>
                {label}
              </Choice>
            ))}
          </Choices>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="block text-sm font-medium text-ink">
              Que s&apos;est-il passé ?
              <select name="incident" defaultValue="aucun" className={inputClass}>
                {INCIDENT_OPTIONS.map(({ key, label }) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-ink">
              Précisions <span className="font-normal text-ink-400">(facultatif)</span>
              <textarea
                name="problemDetails"
                rows={2}
                maxLength={2000}
                placeholder="L'écran s'allume mais ne répond plus…"
                className={inputClass}
              />
            </label>
          </div>
        </div>

        <fieldset hidden={step !== 2} disabled={step !== 2} className="mt-4 space-y-6">
          <p className="text-[15px] text-ink-500">{recap}</p>
          <div className="grid gap-5 md:grid-cols-2">
            <label className="block text-sm font-medium text-ink">
              Nom
              <input name="fullName" required minLength={2} maxLength={120} autoComplete="name" className={inputClass} />
            </label>
            <label className="block text-sm font-medium text-ink">
              Téléphone
              <input
                name="phone"
                type="tel"
                required
                minLength={8}
                maxLength={30}
                autoComplete="tel"
                className={inputClass}
              />
            </label>
          </div>
          <label className="block text-sm font-medium text-ink">
            Email
            <input name="email" type="email" required maxLength={160} autoComplete="email" className={inputClass} />
          </label>

          <Choices legend="Où faire la réparation ?">
            {PICKUP_OPTIONS.map(({ key, label }) => (
              <Choice
                key={key}
                type="radio"
                name="pickup"
                value={key}
                checked={pickup === key}
                onChange={() => setPickup(key)}
                disabled={key === 'domicile' && !homePossible}
                required
              >
                {label}
              </Choice>
            ))}
          </Choices>
          <p className="!mt-3 text-sm text-ink-500">
            {/* Étape 1 : page construite à l'avance, l'heure du client n'est pas encore connue. */}
            {pickup === 'point-relais'
              ? PICKUP_DESCRIPTIONS[pickup]
              : homePossible
              ? `Chez vous : le technicien vient ${step === 2 ? nextVisit(new Date()) : HOME_DELAY}, dès que vous acceptez le prix.`
              : "Chez vous, nous réparons l'écran, la batterie et le connecteur de charge des téléphones. Cette panne se répare à l'atelier."}
          </p>
          {pickup === 'domicile' && <TownField zones={zones} inputClass={inputClass} initial={home?.town} />}

          <div className="flex items-start gap-3 text-sm leading-relaxed text-ink-500">
            <input id="consent" name="consent" type="checkbox" required className="mt-1 h-4 w-4 flex-shrink-0 accent-ink" />
            <p>
              <label htmlFor="consent">
                J&apos;accepte que TOUBA TECH utilise ces informations pour me répondre. Aucune publicité sans mon
                accord.
              </label>{' '}
              <a href="/politique-confidentialite" target="_blank" className="underline underline-offset-4">
                Confidentialité
              </a>
            </p>
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {ERRORS[error]}
          </p>
        )}

        <div className="mt-8 flex flex-col gap-3 md:flex-row-reverse md:justify-between">
          {step === 1 ? (
            <Button type="submit" size="lg">
              Continuer
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <>
              <Button type="submit" size="lg" variant="emerald" disabled={sending}>
                {sending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {sending ? 'Envoi en cours' : pickup === 'domicile' ? 'Demander la visite' : 'Recevoir mon prix'}
              </Button>
              <Button type="button" size="lg" variant="ghost" onClick={() => goTo(1)} disabled={sending}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Modifier la panne
              </Button>
            </>
          )}
        </div>
      </div>
    </form>
  );
}

function Choices({ legend, hint, children }: { legend: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink">
        {legend} {hint && <span className="font-normal text-ink-400">({hint})</span>}
      </legend>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/** Case ou bouton radio natif posé, invisible, sur toute la pastille : clavier et validation du navigateur gardés. */
function Choice({ children, ...input }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="relative">
      <input {...input} className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed" />
      <span className="flex min-h-11 items-center gap-2 rounded-xl border border-ink/20 px-3.5 text-[15px] text-ink transition-colors peer-hover:border-ink/50 peer-disabled:border-ink/10 peer-disabled:text-ink-300 peer-disabled:line-through peer-checked:border-ink peer-checked:bg-ink peer-checked:text-bone peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
        {children}
      </span>
    </label>
  );
}

function SuccessScreen({ reference, emailSent, atHome }: { reference: string; emailSent: boolean; atHome: boolean }) {
  return (
    <div className="rounded-3xl border border-emerald/25 bg-bone p-7 shadow-lift md:p-14">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald text-bone">
        <Check className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
      </span>
      <h2 ref={(title) => title?.focus()} tabIndex={-1} className="mt-6 text-h1 text-ink outline-none">
        Demande bien reçue
      </h2>
      <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-ink-500">
        {atHome
          ? "Nous vous contactons pour confirmer le prix et l'heure de la visite."
          : 'Nous vous répondons avec un prix sous 24h ouvrées.'}
        {emailSent && ' Un email de confirmation vient de partir vers votre boîte.'}
      </p>
      <p className="mt-6 text-sm text-ink-500">
        Référence <strong className="font-mono font-medium text-ink">{reference}</strong>
      </p>
      <a
        href={`tel:${BUSINESS.telephone}`}
        className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <Phone className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
        <span>
          C&apos;est urgent&nbsp;? Appelez le <span className="whitespace-nowrap">{BUSINESS.telephoneDisplay}</span>
        </span>
      </a>
    </div>
  );
}
