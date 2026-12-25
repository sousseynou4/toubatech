'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { TownField } from '@/components/diagnostic/TownField';
import { BRAND_CATALOG, COLORS, DEVICE_OPTIONS, PICKUP_OPTIONS, PROBLEM_OPTIONS, type DeviceType } from '@/components/diagnostic/types';
import type { TravelZone } from '@/lib/deplacement';
import { eurosToCents } from '@/lib/invoice';
import { MANUAL_ORIGINS } from '@/lib/origin';

const field = 'mt-1 block w-full rounded-lg border border-ink/20 bg-bone px-3 py-2.5 text-base text-ink placeholder:text-ink-300 sm:text-sm';
const label = 'block text-xs text-ink-500';

/** Client reçu par téléphone ou à l'atelier. */
export function RequestForm({ zones }: { zones: TravelZone[] }) {
  const router = useRouter();
  const [device, setDevice] = useState<DeviceType>('smartphone');
  const [pickup, setPickup] = useState('siege');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const price = String(values.get('price')).trim();
    const cents = price ? eurosToCents(price) : null;
    if (Number.isNaN(cents)) return setError('Prix illisible, par exemple 129 ou 79,50.');
    setBusy(true);
    setError(null);
    const json = await fetch('/api/admin/diagnostics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...Object.fromEntries(values), problems: values.getAll('problems'), incident: 'aucun', priceCents: cents }),
    })
      .then((res) => res.json())
      .catch(() => ({ error: 'Session expirée ou connexion coupée : rechargez la page.' }));
    if (json.ok) {
      router.push(`/admin/${json.reference}`);
      router.refresh();
    } else {
      setError(json.error);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6 rounded-2xl border border-ink/10 bg-bone p-5 md:p-7">
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={label}>Nom<input name="fullName" required minLength={2} maxLength={120} className={field} /></label>
        <label className={label}>Téléphone<input name="phone" type="tel" required minLength={8} maxLength={30} className={field} /></label>
        <label className={label}>Email (facultatif)<input name="email" type="email" maxLength={160} className={field} /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <label className={label}>
          Appareil
          <select name="device" value={device} onChange={(e) => setDevice(e.target.value as DeviceType)} className={field}>
            {DEVICE_OPTIONS.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
          </select>
        </label>
        <label className={label}>
          Marque
          <select key={device} name="brand" className={field}>
            {BRAND_CATALOG[device].map((b) => <option key={b}>{b}</option>)}
          </select>
        </label>
        <label className={label}>Modèle<input name="model" required maxLength={120} placeholder="iPhone 13" className={field} /></label>
        <label className={label}>
          Couleur
          <input name="color" maxLength={40} list="colors" className={field} />
          <datalist id="colors">{COLORS.map((c) => <option key={c} value={c} />)}</datalist>
        </label>
      </div>
      <fieldset>
        <legend className={label}>Panne</legend>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
          {PROBLEM_OPTIONS.map((p) => (
            <label key={p.key} className="inline-flex items-center gap-2 py-1.5 text-sm text-ink">
              <input type="checkbox" name="problems" value={p.key} className="h-4 w-4 accent-ink" /> {p.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Lieu
          <select name="pickup" value={pickup} onChange={(e) => setPickup(e.target.value)} className={field}>
            {PICKUP_OPTIONS.map((p) => <option key={p.key} value={p.key}>{p.key === 'domicile' ? 'Chez le client' : p.label}</option>)}
          </select>
        </label>
        {pickup === 'domicile' && <TownField zones={zones} inputClass={field} />}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={label}>
          Comment vous a-t-il connu ?
          <select name="source" required defaultValue="" className={field}>
            <option value="" disabled>Demandez-lui…</option>
            {MANUAL_ORIGINS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label className={label}>
          Où en est-il ?
          <select name="status" className={field}>
            <option value="received">Attend un prix</option>
            <option value="approved">A accepté le prix</option>
            <option value="completed">Réparation terminée</option>
          </select>
        </label>
        <label className={label}>Prix annoncé, sans le déplacement (€)<input name="price" inputMode="decimal" placeholder="129" className={field} /></label>
      </div>
      <label className={label}>Précisions<textarea name="problemDetails" rows={2} maxLength={2000} className={field} /></label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-medium text-bone transition-colors hover:bg-emerald-600 disabled:opacity-50">
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Enregistrer
      </button>
    </form>
  );
}
