'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { leftCents, PART_LABELS, type PartPrice } from '@/lib/crm';
import { centsToInput, eurosToCents, formatDateFr, formatEuros } from '@/lib/invoice';

const text = (cents: number | null) => (cents === null ? '' : centsToInput(cents));
/** Champ vide = null (pas de prix), et non zéro. */
const cents = (value: string) => (value.trim() ? eurosToCents(value) : null);

/** Prix annoncé, pièce achetée et ce qu'il reste. Sert au devis, à la facture et aux prévisions. */
export function PriceCard({
  diagnosticId,
  initial,
  siteTotal,
  parts,
}: {
  diagnosticId: string;
  initial: { price: number | null; travel: number | null; part: number | null; supplier: string };
  siteTotal: number | null;
  parts: PartPrice[];
}) {
  const router = useRouter();
  const [price, setPrice] = useState(text(initial.price));
  const [travel, setTravel] = useState(text(initial.travel));
  const [part, setPart] = useState(text(initial.part));
  const [supplier, setSupplier] = useState(initial.supplier);
  const [chosen, setChosen] = useState<Record<string, PartPrice>>({});
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState<string | null>(null);

  const values = { priceCents: cents(price), travelCents: cents(travel), partCostCents: cents(part) };
  const valid = Object.values(values).every((v) => v === null || v >= 0); // NaN refusé aussi
  const left = valid && values.priceCents !== null ? leftCents(values.priceCents + (values.travelCents ?? 0), values.partCostCents ?? 0) : null;

  /** Une pièce par panne : en choisir une autre remplace la précédente. */
  function choose(p: PartPrice) {
    const next = { ...chosen, [p.problem]: p };
    const list = Object.values(next);
    setChosen(next);
    setPart(text(list.reduce((sum, x) => sum + x.price_cents, 0)));
    setSupplier(Array.from(new Set(list.map((x) => x.supplier))).join(', '));
    setState('idle');
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!valid) return setError('Montant illisible, par exemple 129 ou 79,50.');
    setState('saving');
    setError(null);
    const json = await fetch(`/api/admin/diagnostics/${diagnosticId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...values, partSupplier: supplier || null }),
    })
      .then((res) => res.json())
      .catch(() => ({}));
    setState(json.ok ? 'saved' : 'idle');
    if (json.ok) router.refresh();
    else setError('Prix non enregistré : rechargez la page puis réessayez.');
  }

  const field = 'mt-1 block w-full rounded-lg border border-ink/20 bg-bone px-3 py-2.5 text-base text-ink sm:text-sm';
  const label = 'text-xs text-ink-500';
  const edit = (set: (value: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value);
    setState('idle');
  };

  return (
    <form onSubmit={save}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <label className={label}>Prix de la réparation (€)<input inputMode="decimal" value={price} onChange={edit(setPrice)} className={field} /></label>
        <label className={label}>Déplacement ou retour (€)<input inputMode="decimal" value={travel} onChange={edit(setTravel)} className={field} /></label>
        <label className={label}>Pièce, TVA comprise (€)<input inputMode="decimal" value={part} onChange={edit(setPart)} className={field} /></label>
        <label className={label}>Fournisseur<input maxLength={120} value={supplier} onChange={edit(setSupplier)} className={field} /></label>
      </div>

      {(siteTotal !== null || parts.length > 0) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {siteTotal !== null && (
            <button type="button" onClick={() => edit(setPrice)({ target: { value: text(siteTotal) } })} className="rounded-full border border-ink/20 px-3 py-2 text-left text-xs text-ink transition-colors hover:border-ink">
              Prix du site : {formatEuros(siteTotal)}
            </button>
          )}
          {parts.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={chosen[p.problem]?.id === p.id}
              onClick={() => choose(p)}
              title={`Relevé le ${formatDateFr(p.checked_on)}`}
              className="rounded-full border border-ink/20 px-3 py-2 text-left text-xs text-ink transition-colors hover:border-ink aria-pressed:border-emerald-500 aria-pressed:bg-emerald/10"
            >
              {[PART_LABELS[p.problem], p.quality].filter(Boolean).join(' ')}, {p.supplier} : {formatEuros(p.price_cents)}
            </button>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink-500" aria-live="polite">
          {left === null ? (
            'Indiquez le prix pour voir ce qu’il vous reste.'
          ) : (
            <>
              {left < 0 ? 'Vous perdez' : 'Il vous reste'}{' '}
              <strong className={`text-lg font-medium ${left < 0 ? 'text-red-700' : 'text-emerald-600'}`}>{formatEuros(Math.abs(left))}</strong>{' '}
              {values.partCostCents === null ? 'avant achat de la pièce' : 'après cotisations et pièce'}
            </>
          )}
        </p>
        <button type="submit" disabled={state === 'saving'} className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-bone transition-colors hover:bg-ink-700 disabled:opacity-50">
          {state === 'saving' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {state === 'saved' ? 'Enregistré' : 'Enregistrer le prix'}
        </button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    </form>
  );
}
