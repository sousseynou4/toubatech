'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

/** Note de la fiche Google, recopiée à la main : le site la montre avec la date du jour. */
export function ReviewsForm({ rating, count }: { rating: string; count: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError(null);
    const json = await fetch('/api/admin/avis', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    })
      .then((res) => res.json())
      .catch(() => ({}));
    setBusy(false);
    if (!json.ok) return setError(json?.error?.message || "Rien n'a été enregistré. Vérifiez votre connexion, puis réessayez.");
    form.closest('details')?.removeAttribute('open');
    router.refresh();
  }

  const field = 'mt-1 block w-full rounded-lg border border-ink/20 bg-bone px-3 py-2.5 text-base text-ink sm:text-sm';
  const label = 'block w-28 text-xs text-ink-500';

  return (
    <form onSubmit={submit}>
      <div className="flex flex-wrap items-end gap-3">
        <label className={label}>
          Note sur 5
          <input name="rating" inputMode="decimal" autoComplete="off" defaultValue={rating} className={field} />
        </label>
        <label className={label}>
          Nombre d&apos;avis
          <input name="count" inputMode="numeric" autoComplete="off" defaultValue={count} className={field} />
        </label>
        <button type="submit" disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-medium text-bone transition-colors hover:bg-emerald-600 disabled:opacity-50">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Enregistrer
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </form>
  );
}
