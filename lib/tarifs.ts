import { unstable_cache } from 'next/cache';
import { z } from 'zod';
import { DEFAULT_PRICES, PRICED_REPAIRS, type ModelPrices } from '@/app/(public)/reparation/data';
import { getServerSupabase } from './supabase';

/** revalidateTag(PRICES_TAG) met à jour toutes les pages qui affichent un prix. */
export const PRICES_TAG = 'tarifs';

export interface PriceRow extends ModelPrices {
  id: string;
}

/** Prix envoyés par le formulaire : une panne absente n'a pas de prix. */
export const pricesSchema = z.record(
  z.enum(Object.keys(PRICED_REPAIRS) as [string, ...string[]]),
  z.number().int('Tapez un prix sans centimes, par exemple 129').positive().max(5000, 'Prix trop élevé : 5 000 € au plus')
);

/** Par marque, puis dans l'ordre naturel (« 9 » avant « 11 ») ; les « autres modèles » à la fin. */
const inOrder = (a: PriceRow, b: PriceRow) =>
  a.brand.localeCompare(b.brand, 'fr') || Number(!a.model) - Number(!b.model) || a.model.localeCompare(b.model, 'fr', { numeric: true });

/** Lignes de Admin › Tarifs, lues directement. Lève une erreur si la lecture échoue. */
export async function readPriceRows(cached = false): Promise<PriceRow[]> {
  const { data, error } = await getServerSupabase(cached).from('repair_prices').select('id, brand, model, prices');
  if (error) throw error;
  return (data as PriceRow[]).sort(inOrder);
}

// Vercel garde ce cache d'une version du site à l'autre : la construction relit toujours la base, sinon d'anciens prix ressortent.
const build = process.env.NEXT_PHASE === 'phase-production-build' ? String(Date.now()) : '';
const cachedRows = unstable_cache(() => readPriceRows(true), [PRICES_TAG, build], { tags: [PRICES_TAG], revalidate: 900 });

/**
 * Prix affichés aux clients. Les pages restent construites à l'avance et changent dès qu'un prix est enregistré dans Tarifs.
 * shortcut: un prix changé en SQL met jusqu'à une demi-heure à paraître ; enregistrer un prix dans Tarifs pour l'avoir tout de suite.
 * Base muette et rien en mémoire : la grille de secours s'affiche, un quart d'heure au plus.
 */
export async function readPrices(): Promise<ModelPrices[]> {
  const rows = await cachedRows().catch((error) => console.error('[tarifs] read failed:', error));
  return rows?.length ? rows.map(({ brand, model, prices }) => ({ brand, model, prices })) : DEFAULT_PRICES;
}
