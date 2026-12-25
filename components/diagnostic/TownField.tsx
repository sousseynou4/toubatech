'use client';

import { useState } from 'react';
import { travelCents, type TravelZone } from '@/lib/deplacement';

export const OTHER = 'Autre commune';

export function TownOptions({ zones }: { zones: TravelZone[] }) {
  return (
    <>
      <option value="" disabled>
        Choisissez…
      </option>
      {zones.map((zone) => (
        <optgroup key={zone.euros} label={`Déplacement ${zone.euros} €`}>
          {zone.towns.map((name) => (
            <option key={name} value={name}>
              {name} · {zone.euros} €
            </option>
          ))}
        </optgroup>
      ))}
      <option value={OTHER}>{OTHER} · sur devis</option>
    </>
  );
}

/**
 * Commune du client et frais de déplacement.
 * Hors grille, un second champ du même nom demande la commune : dans un FormData, le dernier l'emporte.
 */
export function TownField({ zones, inputClass, initial = '' }: { zones: TravelZone[]; inputClass: string; initial?: string }) {
  const [town, setTown] = useState(initial);
  const cents = travelCents(zones, town);
  const label = 'block text-sm font-medium text-ink';

  return (
    <div className="space-y-4">
      <label className={label}>
        Votre commune
        <select name="city" required value={town} onChange={(e) => setTown(e.target.value)} className={inputClass}>
          <TownOptions zones={zones} />
        </select>
      </label>
      {town === OTHER && (
        <label className={label}>
          Laquelle ?
          <input name="city" required maxLength={80} autoComplete="address-level2" className={inputClass} />
        </label>
      )}
      {town && (
        <p className="text-sm text-ink-500">
          {cents === null
            ? 'Le prix du déplacement sera dans votre devis.'
            : `Déplacement : ${cents / 100} €, en plus du prix de la réparation.`}
        </p>
      )}
    </div>
  );
}
