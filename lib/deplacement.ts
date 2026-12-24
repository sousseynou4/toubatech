/**
 * Réparation à domicile : communes, frais de déplacement et délai promis.
 * Source unique pour le site, le formulaire, les emails et l'admin.
 *
 * Grille fixée le 24/12/2026 d'après la distance par la route depuis le centre de Lorient (IGN) :
 * jusqu'à 4, 10, 18 puis 25 km. Au-delà, le déplacement est chiffré dans le devis.
 */
export const TRAVEL_ZONES = [
  { euros: 10, towns: ['Lorient', 'Lanester'] },
  { euros: 20, towns: ['Ploemeur', 'Larmor-Plage', 'Caudan', 'Quéven'] },
  { euros: 30, towns: ['Pont-Scorff', 'Gestel', 'Cléguer', 'Guidel', 'Hennebont', 'Kervignac', 'Inzinzac-Lochrist'] },
  { euros: 40, towns: ['Plouay', 'Merlevenez', 'Locmiquélic', 'Quimperlé', 'Port-Louis', 'Languidic', 'Plouhinec', 'Riantec'] },
];

export const TRAVEL_FROM = TRAVEL_ZONES[0].euros;
export const OTHER_TOWNS = TRAVEL_ZONES.flatMap((z) => z.towns).length - 1; // toutes sauf Lorient

/** Pannes réparables chez le client, sur un téléphone. Le reste demande le matériel de l'atelier. */
export const HOME_PROBLEMS = ['ecran', 'batterie', 'charge'];

/** Promesse publique : la même partout, publicités comprises. */
export const HOME_DELAY = "aujourd'hui ou demain";

/** Promesse tenue à l'heure où la page est lue : ni visite le dimanche, ni départ après 17 h (l'atelier ferme à 19 h). */
export function nextVisit(now: Date): string {
  const day = now.getDay(); // 0 = dimanche
  const late = now.getHours() >= 17;
  if (day === 6) return late ? 'lundi' : "aujourd'hui ou lundi";
  return day === 0 || late ? 'demain' : HOME_DELAY;
}

/** Frais en centimes ; null hors grille : le montant est donné avec le devis. */
export function travelCents(town: string): number | null {
  const zone = TRAVEL_ZONES.find((z) => z.towns.includes(town));
  return zone ? zone.euros * 100 : null;
}

/** « Ploemeur · déplacement 20 € » */
export function travelLabel(town: string, cents = travelCents(town)): string {
  return `${town} · déplacement ${cents === null ? 'sur devis' : `${cents / 100} €`}`;
}
