import type { ReactNode } from 'react';
import { SignaturePad } from '@/components/admin/SignaturePad';
import { feeLabel } from '@/lib/deplacement';
import { PAYMENT_METHODS, formatDateFr, formatEuros, todayParis } from '@/lib/invoice';
import { DEVICE_LABELS, PROBLEM_LABELS } from '@/lib/labels';
import { BUSINESS, FULL_ADDRESS, LEGAL } from '@/lib/site';

export interface SheetRequest {
  reference: string;
  device: string;
  brand: string;
  model: string;
  color: string | null;
  problems: string[];
  full_name: string;
  email: string | null;
  phone: string;
  pickup: string;
  city: string | null;
  price_cents: number | null;
  travel_cents: number | null;
}

/** Prix annoncé ; null tant qu'un montant manque. À l'atelier, pas de frais sauf s'ils sont notés sur la demande. */
export function sheetTotal(d: SheetRequest) {
  const fee = d.pickup === 'siege' ? d.travel_cents ?? 0 : d.travel_cents;
  return { fee, total: d.price_cents === null || fee === null ? null : d.price_cents + fee };
}

/**
 * Fiche signée par le client et remise en double.
 * Contenu demandé par le label QualiRépar (référentiel du 15/02/2026, 6.3.5), accord aligné sur les articles 12 et 13 des CGV.
 * shortcut: rien n'est enregistré, la fiche se garde en PDF ; ajouter des colonnes en base si l'adresse et l'IMEI doivent resservir.
 */
export function RepairSheet({ request: d }: { request: SheetRequest }) {
  const { fee, total } = sheetTotal(d);
  const euros = (cents: number | null) => (cents === null ? '…………… €' : formatEuros(cents));

  return (
    <article className="mx-auto max-w-[210mm] bg-white p-5 text-sm leading-snug text-graphite shadow-soft md:p-10 print:max-w-none print:p-0 print:text-[13px] print:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/15 pb-4 print:pb-3">
        <div>
          <p className="text-xl font-semibold tracking-tight text-ink">
            TOUBA <span className="text-emerald">TECH</span>
          </p>
          <p>{LEGAL.ownerWithStatus} · SIRET {LEGAL.siret}</p>
          <p>{FULL_ADDRESS}</p>
          <p>{BUSINESS.telephoneDisplay} · {BUSINESS.email}</p>
        </div>
        <div className="sm:text-right">
          <h1 className="text-xl font-semibold text-ink">Fiche de prise en charge</h1>
          <p className="font-mono">{d.reference}</p>
          <p>{formatDateFr(todayParis())}</p>
        </div>
      </header>

      <div className="sm:grid sm:grid-cols-2 sm:gap-x-8 print:grid print:grid-cols-2 print:gap-x-6">
        <Block title="Client">
          <p className="font-medium">{d.full_name}</p>
          <p className="break-words">{[d.phone, d.email].filter(Boolean).join(' · ')}</p>
          <Field label="Adresse complète" lines={3} />
        </Block>

        <Block title="Appareil">
          <p className="font-medium">
            {[DEVICE_LABELS[d.device] ?? d.device, d.brand, d.model, d.color].filter(Boolean).join(' ')}
          </p>
          <Field label="IMEI ou numéro de série" hint="Sur un téléphone, composez *#06#" />
          <Field label="État constaté (allumage, chocs, rayures)" lines={2} />
        </Block>
      </div>

      <Block title="Réparation">
        <p className="font-medium">{d.problems.map((p) => PROBLEM_LABELS[p] ?? p).join(' + ')}</p>
        <Choices label="Pièce" options={['aucune', "neuve d'origine", 'neuve de qualité équivalente', "reconditionnée ou d'occasion, avec mon accord"]} />
        <Choices label="Pièce remplacée" options={['laissée à TOUBA TECH (recyclage ou revente)', 'rendue au client']} />
      </Block>

      <Block title="Prix annoncé avant la réparation">
        <dl>
          <Price label="Réparation, pièce et main-d'œuvre comprises" value={euros(d.price_cents)} />
          {fee !== 0 && <Price label={feeLabel(d.pickup, d.city)} value={euros(fee)} />}
          <Price label="Total à ne pas dépasser sans mon accord" value={euros(total)} strong />
        </dl>
        <p>Devis gratuit. {LEGAL.vat}. Le prix est payé une fois l&apos;appareil réparé et testé.</p>
        <Field label="Acompte ou frais de prise en charge déjà versés" value="Aucun" />
        <Choices label="Paiement" options={PAYMENT_METHODS} />
      </Block>

      <Block title="Accord du client">
        <p>
          {d.pickup === 'siege'
            ? "J'accepte la réparation et le prix indiqués ci-dessus."
            : `J'ai accepté ce prix par écrit (e-mail ou SMS) avant ${d.pickup === 'domicile' ? 'la visite' : "l'envoi de l'appareil"}. Je demande que la réparation soit faite tout de suite, sans attendre la fin du délai de rétractation de 14 jours, et je reconnais perdre ce droit une fois la réparation entièrement exécutée.`}{' '}
          TOUBA TECH me conseille de sauvegarder mes données avant la réparation, qui comporte un risque de perte.
        </p>
        <p>
          TOUBA TECH ne consulte les données de l&apos;appareil que si la réparation l&apos;exige et les garde confidentielles.
          Réparation garantie 12 mois, pièce et main-d&apos;œuvre, en plus des garanties légales. Conditions générales de
          vente : toubatech.eu/cgv
        </p>
        <div className="break-inside-avoid pt-1 sm:w-1/2 print:w-1/2">
          <p className="mb-1 font-medium">Signature du client</p>
          <SignaturePad />
        </div>
      </Block>
    </article>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-4 space-y-2 print:mt-3 print:space-y-1.5">
      <h2 className="border-b border-ink/10 pb-1 font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

/**
 * À remplir à l'écran, ou au stylo une fois la fiche imprimée.
 * Pas un <textarea> : il coupe à l'impression ce qui dépasse, ce cadre s'agrandit avec le texte.
 */
function Field({ label, hint, lines = 1, value }: { label: string; hint?: string; lines?: number; value?: string }) {
  return (
    <div>
      <p>
        {label}
        {hint && <span className="text-ink-400 print:hidden"> ({hint})</span>}
      </p>
      {/* 16 px au téléphone : en dessous, l'iPhone zoome sur le champ. */}
      <div
        role="textbox"
        aria-label={label}
        aria-multiline="true"
        tabIndex={0}
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        style={{ minHeight: `calc(${lines * 1.375}em + 0.75rem)` }}
        className="mt-1 whitespace-pre-wrap break-words rounded-md border border-ink/40 px-2 py-1.5 text-base leading-snug sm:text-sm print:py-1 print:text-[13px]"
      >
        {value}
      </div>
    </div>
  );
}

function Choices({ label, options }: { label: string; options: string[] }) {
  return (
    <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2 print:gap-y-1">
      <legend className="float-left mr-1">{label} :</legend>
      {options.map((option) => (
        <label key={option} className="inline-flex items-center gap-1.5">
          <input type="checkbox" className="h-4 w-4 accent-ink" /> {option}
        </label>
      ))}
    </fieldset>
  );
}

function Price({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 py-0.5 ${strong ? 'mt-1 border-t border-ink pt-1 font-semibold text-ink' : ''}`}>
      <dt>{label}</dt>
      <dd className="whitespace-nowrap font-mono">{value}</dd>
    </div>
  );
}
