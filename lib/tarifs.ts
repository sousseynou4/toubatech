import { unstable_cache } from 'next/cache';
import { z } from 'zod';
import { DEFAULT_PRICES, PRICED_REPAIRS, type ModelPrices } from '@/app/(public)/reparation/data';
import { DEFAULT_ZONES, type TravelZone } from './deplacement';
import { eurosToCents } from './invoice';
import { getServerSupabase } from './supabase';

/** revalidateTag(PRICES_TAG) met à jour toutes les pages qui affichent un prix ou des frais de déplacement. */
export const PRICES_TAG = 'tarifs';
/** Ligne de la table site_settings qui garde les frais de déplacement. */
export const ZONES_KEY = 'deplacement';

export interface PriceRow extends ModelPrices {
  id: string;
}

/** Prix envoyés par le formulaire : une panne absente n'a pas de prix. */
export const pricesSchema = z.record(
  z.enum(Object.keys(PRICED_REPAIRS) as [string, ...string[]]),
  z.number().int('Tapez un prix sans centimes, par exemple 129').positive().max(5000, 'Prix trop élevé : 5 000 € au plus')
);

const sameTown = new Intl.Collator('fr', { sensitivity: 'base', ignorePunctuation: true });
/** Tapé tout en majuscules ou tout en minuscules : les clients lisent « Lanester », « Port-Louis ». Sinon, gardé tel quel. */
const townName = (typed: string) => {
  const name = typed.trim().replace(/\s+/g, ' ');
  if (name !== name.toUpperCase() && name !== name.toLowerCase()) return name;
  return name.toLowerCase().replace(/(^|[ -])\p{L}/gu, (start) => start.toUpperCase());
};

/** Frais envoyés par le formulaire : un prix par ligne et ses communes, séparées par des virgules. Une ligne vide est ignorée. */
const zoneLine = z.object({ euros: z.string().transform((typed) => typed.replace('€', '').trim()), towns: z.string() });
export const zonesSchema = z.array(zoneLine).transform((lines, ctx): TravelZone[] => {
  const refuse = (message: string) => {
    ctx.addIssue({ code: 'custom', message });
    return z.NEVER;
  };
  const zones = new Map<number, string[]>();
  const seen: string[] = [];
  for (const line of lines) {
    const towns = line.towns.split(/[,;\n]/).map(townName).filter(Boolean);
    if (!line.euros && !towns.length) continue;
    if (!towns.length) return refuse(`Écrivez les communes à ${line.euros} €, ou effacez ce prix.`);
    const cents = line.euros ? eurosToCents(line.euros) : NaN;
    if (!(cents >= 0 && cents <= 30000) || cents % 100) return refuse(`${towns[0]} : tapez un prix sans centimes, 300 € au plus.`);
    for (const town of towns) {
      // Ces noms sont montrés aux clients et à Google. Un point ou un « / » à la place d'une virgule s'arrête ici aussi.
      if (!/^\p{L}[\p{L}' ’()-]{1,39}$/u.test(town)) return refuse(`« ${town} » n'est pas un nom de commune. Séparez les communes par une virgule.`);
      if (seen.some((t) => sameTown.compare(t, town) === 0)) return refuse(`${town} est écrite deux fois : gardez-la à un seul prix.`);
      seen.push(town);
    }
    zones.set(cents / 100, [...(zones.get(cents / 100) ?? []), ...towns]);
  }
  if (!seen.includes('Lorient')) return refuse("Gardez Lorient dans la liste : tout le site l'annonce.");
  return Array.from(zones, ([euros, towns]) => ({ euros, towns })).sort((a, b) => a.euros - b.euros);
});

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

/** Une ligne de la table site_settings, lue directement ; null si rien n'a été enregistré. Lève une erreur si la lecture échoue. */
async function readSetting(key: string, cached = false) {
  const { data, error } = await getServerSupabase(cached).from('site_settings').select('value').eq('key', key).maybeSingle();
  if (error) throw error;
  return data?.value ?? null;
}

const cachedSetting = unstable_cache((key: string) => readSetting(key, true), ['site_settings', build], { tags: [PRICES_TAG], revalidate: 900 });

/** Réglage montré aux clients ; `start` si rien n'a été enregistré. Mêmes règles que readPrices. */
export async function siteSetting<T>(key: string, start: T): Promise<T> {
  return (await cachedSetting(key).catch((error) => console.error(`[${key}] read failed:`, error))) || start;
}

/** Frais réglés dans Admin › Tarifs, lus directement ; la grille de départ si rien n'a été enregistré. Lève une erreur si la lecture échoue. */
export const readZoneRow = async (): Promise<TravelZone[]> => (await readSetting(ZONES_KEY)) ?? DEFAULT_ZONES;

/** Frais de déplacement montrés aux clients et notés sur leur demande. */
export const readZones = () => siteSetting(ZONES_KEY, DEFAULT_ZONES);
