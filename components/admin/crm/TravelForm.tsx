'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import type { TravelZone } from '@/lib/deplacement';

/** Frais de déplacement : un prix par ligne et ses communes, plus une ligne vide pour ajouter un prix. */
export function TravelForm({ zones }: { zones: TravelZone[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = new FormData(form);
    const towns = values.getAll('towns');
    setBusy(true);
    setError(null);
    const json = await fetch('/api/admin/tarifs/deplacement', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values.getAll('euros').map((euros, i) => ({ euros, towns: towns[i] }))),
    })
      .then((res) => res.json())
      .catch(() => ({}));
    setBusy(false);
    if (!json.ok) return setError(json?.error?.message || "Rien n'a été enregistré. Vérifiez votre connexion, puis réessayez.");
    const card = form.closest('details');
    card?.removeAttribute('open');
    card?.scrollIntoView({ block: 'center' }); // formulaire long : en se fermant, il laisserait la liste à jour hors de l'écran
    router.refresh();
  }

  const field = 'mt-1 block w-full rounded-lg border border-ink/20 bg-bone px-3 py-2.5 text-base text-ink sm:text-sm';
  const label = 'block text-xs text-ink-500';

  return (
    <form onSubmit={submit} className="space-y-3">
      {[...zones, null].map((zone, i) => (
        <div key={i} className="flex items-start gap-3">
          <label className={`${label} w-20 flex-none`}>
            {zone ? 'Prix (€)' : 'Autre prix'}
            <input name="euros" inputMode="numeric" autoComplete="off" defaultValue={zone?.euros} className={field} />
          </label>
          <label className={`${label} min-w-0 flex-1`}>
            Communes, séparées par une virgule
            <textarea name="towns" rows={3} autoComplete="off" autoCapitalize="words" defaultValue={zone?.towns.join(', ')} className={`${field} [field-sizing:content]`} />
          </label>
        </div>
      ))}
      <p className="text-xs text-ink-500">Pour retirer un prix, effacez aussi ses communes. Les demandes déjà reçues ne changent pas.</p>
      <button type="submit" disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-medium text-bone transition-colors hover:bg-emerald-600 disabled:opacity-50">
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Enregistrer les frais
      </button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
  );
}
