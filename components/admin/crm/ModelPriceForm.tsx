'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { PRICED_REPAIRS } from '@/app/(public)/reparation/data';
import { BRAND_CATALOG } from '@/components/diagnostic/types';
import { eurosToCents } from '@/lib/invoice';
import type { PriceRow } from '@/lib/tarifs';

/** Ajouter un modèle avec ses prix, ou changer les prix de celui passé dans `row`. */
export function ModelPriceForm({ row }: { row?: PriceRow }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const prices: Record<string, number> = {};
    for (const [problem, name] of Object.entries(PRICED_REPAIRS)) {
      const typed = values[problem].replace('€', '').trim();
      if (!typed) continue;
      const cents = eurosToCents(typed);
      if (!(cents > 0) || cents % 100) return setError(`${name} : tapez un prix sans centimes, par exemple 129.`);
      prices[problem] = cents / 100;
    }
    setBusy(true);
    setError(null);
    setAdded('');
    const json = await fetch(row ? `/api/admin/tarifs/${row.id}` : '/api/admin/tarifs', {
      method: row ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(row ? prices : { brand: values.brand, model: values.model, prices }),
    })
      .then((res) => res.json())
      .catch(() => ({}));
    setBusy(false);
    if (!json.ok) return setError(json?.error?.message || "Rien n'a été enregistré. Vérifiez votre connexion, puis réessayez.");
    if (row) form.closest('details')?.removeAttribute('open');
    else {
      form.reset();
      setAdded(json.model);
    }
    router.refresh();
  }

  const field = 'mt-1 block w-full rounded-lg border border-ink/20 bg-bone px-3 py-2.5 text-base text-ink placeholder:text-ink-300 sm:text-sm';
  const label = 'text-xs text-ink-500';

  return (
    <form onSubmit={submit}>
      <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {!row && (
          <>
            <label className={label}>
              Marque
              <select name="brand" required defaultValue="" className={field}>
                <option value="" disabled>Choisissez…</option>
                {BRAND_CATALOG.smartphone.filter((b) => b !== 'Autre').map((b) => <option key={b}>{b}</option>)}
              </select>
            </label>
            <label className={`${label} sm:col-span-2 lg:col-span-5`}>
              Modèle
              <input name="model" required maxLength={60} autoComplete="off" autoCapitalize="words" placeholder="iPhone 16 Pro" className={field} />
            </label>
          </>
        )}
        {Object.entries(PRICED_REPAIRS).map(([problem, name]) => (
          <label key={problem} className={label}>
            {name} (€)
            <input name={problem} inputMode="numeric" autoComplete="off" defaultValue={row?.prices[problem]} className={field} />
          </label>
        ))}
      </div>
      <button type="submit" disabled={busy} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-medium text-bone transition-colors hover:bg-emerald-600 disabled:opacity-50">
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} {row ? 'Enregistrer les prix' : 'Ajouter le modèle'}
      </button>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {added && <p role="status" className="mt-3 text-sm text-emerald-700">{added} est ajouté, dans la liste ci-dessous et sur le site.</p>}
    </form>
  );
}
