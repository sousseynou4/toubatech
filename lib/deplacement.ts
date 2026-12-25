/**
 * Réparation à domicile : communes, frais de déplacement et délai promis.
 * Les frais se règlent dans Admin › Tarifs ; côté serveur, readZones() (lib/tarifs.ts) les lit.
 */

/** Un prix et les communes qui le paient. Une grille va toujours du moins cher au plus cher. */
export interface TravelZone {
  euros: number;
  towns: string[];
}

/**
 * Grille de départ, gardée en secours. Fixée le 24/12/2026 d'après la distance par la route depuis le centre
 * de Lorient (IGN) : jusqu'à 4, 10, 18 puis 25 km. Au-delà, le déplacement est chiffré dans le devis.
 */
export const DEFAULT_ZONES: TravelZone[] = [
  { euros: 10, towns: ['Lorient', 'Lanester'] },
  { euros: 20, towns: ['Ploemeur', 'Larmor-Plage', 'Caudan', 'Quéven'] },
  { euros: 30, towns: ['Pont-Scorff', 'Gestel', 'Cléguer', 'Guidel', 'Hennebont', 'Kervignac', 'Inzinzac-Lochrist'] },
  { euros: 40, towns: ['Plouay', 'Merlevenez', 'Locmiquélic', 'Quimperlé', 'Port-Louis', 'Languidic', 'Plouhinec', 'Riantec'] },
];

/** Ce que les pages disent des frais : « 10 € », « 10 à 40 € », « à Lorient et dans 20 communes autour ». */
export function travelFacts(zones: TravelZone[]) {
  const low = zones[0].euros;
  const high = zones[zones.length - 1].euros;
  const towns = zones.flatMap((z) => z.towns);
  return {
    from: `${low}\u00a0€`,
    range: `${low === high ? '' : `${low}\u00a0à\u00a0`}${high}\u00a0€`,
    where: towns.length > 2 ? `à Lorient et dans ${towns.length - 1} communes autour` : towns.map((t) => `à ${t}`).join(' et '),
  };
}

/** Pannes réparables chez le client, sur un téléphone. Le reste demande le matériel de l'atelier. */
export const HOME_PROBLEMS = ['ecran', 'batterie', 'charge'];

/** Promesse publique : la même partout, publicités comprises. */
export const HOME_DELAY = "aujourd'hui ou demain";

const FIXED_HOLIDAYS = ['1/1', '1/5', '8/5', '14/7', '15/8', '1/11', '11/11', '25/12']; // jour/mois

/** Dimanche ou jour férié. */
function isClosed(date: Date): boolean {
  const y = date.getFullYear();
  // Pâques : 22 mars + a + b jours. shortcut: exact jusqu'en 2048, ajouter les exceptions de la règle ensuite.
  const a = (19 * (y % 19) + 24) % 30;
  const b = (2 * (y % 4) + 4 * (y % 7) + 6 * a + 5) % 7;
  // Lundi de Pâques, Ascension, lundi de Pentecôte
  const afterEaster = [1, 39, 50].map((n) => new Date(y, 2, 22 + a + b + n).toDateString());
  const dayMonth = `${date.getDate()}/${date.getMonth() + 1}`;
  return date.getDay() === 0 || FIXED_HOLIDAYS.includes(dayMonth) || afterEaster.includes(date.toDateString());
}

/** Promesse tenue à l'heure où la page est lue : ni visite un jour fermé, ni départ après 17 h (l'atelier ferme à 19 h). */
export function nextVisit(now: Date): string {
  const inDays = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
  let wait = 1;
  while (isClosed(inDays(wait))) wait++;
  const next = wait === 1 ? 'demain' : inDays(wait).toLocaleDateString('fr-FR', { weekday: 'long' });
  return isClosed(now) || now.getHours() >= 17 ? next : `aujourd'hui ou ${next}`;
}

/** Frais en centimes ; null hors grille : le montant est donné avec le devis. */
export function travelCents(zones: TravelZone[], town: string): number | null {
  const zone = zones.find((z) => z.towns.includes(town));
  return zone ? zone.euros * 100 : null;
}

/** « Ploemeur · déplacement 20 € » */
export function travelLabel(town: string, cents: number | null): string {
  return `${town} · déplacement ${cents === null ? 'sur devis' : `${cents / 100} €`}`;
}

/** Frais en plus de la réparation : le déplacement, ou le retour d'un colis. */
export const feeLabel = (pickup: string, town: string | null) =>
  pickup === 'point-relais' ? 'Retour par colis' : `Déplacement${town ? ` à ${town}` : ''}`;
