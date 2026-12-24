'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { BRAND_CATALOG } from '@/components/diagnostic/types';
import { PART_LABELS, type PartPrice } from '@/lib/crm';
import { centsToInput, eurosToCents } from '@/lib/invoice';

const BRANDS = Array.from(new Set(Object.values(BRAND_CATALOG).flat()));

/** Ajouter un prix de pièce, ou modifier celui passé dans `part`. La page fournit la liste `suppliers`. */
export function PartPriceForm({ part }: { part?: PartPrice }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const { price, ...values } = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const cents = eurosToCents(price);
    if (!(cents > 0)) return setError('Indiquez un prix, par exemple 46,44.');
    setBusy(true);
    setError(null);
    const json = await fetch('/api/admin/part-prices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...values, price_cents: cents, id: part?.id }),
    })
      .then((res) => res.json())
      .catch(() => ({}));
    setBusy(false);
    if (!json.ok) return setError(json?.error?.message || "Le prix n'a pas été enregistré. Réessayez.");
    if (part) form.closest('details')?.removeAttribute('open');
    else form.reset();
    router.refresh();
  }

  const field = 'mt-1 block w-full rounded-lg border border-ink/20 bg-bone px-3 py-2.5 text-base text-ink placeholder:text-ink-300 sm:text-sm';
  const label = 'text-xs text-ink-500';

  return (
    <form onSubmit={submit}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <label className={label}>
          Marque
          <select name="brand" defaultValue={part?.brand} className={field}>
            {BRANDS.map((b) => <option key={b}>{b}</option>)}
          </select>
        </label>
        <label className={label}>Modèle<input name="model" required maxLength={80} defaultValue={part?.model} placeholder="iPhone 13" className={field} /></label>
        <label className={label}>
          Pièce
          <select name="problem" defaultValue={part?.problem} className={field}>
            {Object.entries(PART_LABELS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
        </label>
        <label className={label}>Qualité<input name="quality" maxLength={80} defaultValue={part?.quality} placeholder="Soft OLED" className={field} /></label>
        <label className={label}>
          Fournisseur
          <input name="supplier" required maxLength={80} defaultValue={part?.supplier} list="suppliers" className={field} />
        </label>
        <label className={label}>
          Prix payé, TVA comprise (€)
          <input
            name="price"
            required
            inputMode="decimal"
            defaultValue={part && centsToInput(part.price_cents)}
            placeholder="46,44"
            className={field}
          />
        </label>
      </div>
      <button type="submit" disabled={busy} className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-medium text-bone transition-colors hover:bg-emerald-600 disabled:opacity-50">
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Enregistrer
      </button>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    </form>
  );
}
