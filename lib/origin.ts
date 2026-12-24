const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];

/** Lien de pub (utm_*) d'abord, sinon site de provenance, sinon « direct ». */
export function readOrigin(search: string, referrer: string, host: string): string {
  const params = new URLSearchParams(search);
  const utm = UTM.map((key) => params.get(key)?.trim()).filter(Boolean).join(' / ');
  if (utm) return utm.slice(0, 200);
  const bare = (name: string) => name.replace(/^www\./, '');
  let from = '';
  try {
    from = bare(new URL(referrer).hostname);
  } catch {
    // Pas de provenance : adresse tapée, favori, application…
  }
  if (!from || from === bare(host)) return 'direct';
  return from.match(/(gemini|google|bing|facebook|instagram|tiktok|chatgpt|perplexity)\./)?.[1] ?? from;
}

let origin: string | undefined;

/**
 * Origine de la visite. L'en-tête l'appelle à l'arrivée, ce qui fige la valeur pour toute la visite.
 * Gardée en mémoire seulement (ni cookie ni stockage) : pas de bandeau de consentement à afficher.
 */
export function visitOrigin(): string {
  return (origin ??= readOrigin(window.location.search, document.referrer, window.location.hostname));
}

/** Origines à cocher pour un appel ou un passage à l'atelier. Mêmes mots que le suivi automatique quand il existe. */
export const MANUAL_ORIGINS = [
  { value: 'google', label: 'Google' },
  { value: 'Publicité Facebook ou Instagram', label: 'Publicité Facebook ou Instagram' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'Bouche-à-oreille', label: 'Bouche-à-oreille' },
  { value: 'Déjà client', label: 'Déjà client' },
  { value: "Passage devant l'atelier", label: "Passage devant l'atelier" },
  { value: 'Autre', label: 'Autre' },
];

/** Les demandes d'avant le suivi portent « web » : leur origine n'est pas connue. */
export function originLabel(source: string | null): string {
  if (source === 'direct') return 'Accès direct';
  if (!source || source === 'web') return 'Inconnue';
  const label = source.replace('meta / paid_social', 'Publicité Facebook ou Instagram'); // utm_source / utm_medium des pubs Meta
  return label[0].toUpperCase() + label.slice(1);
}
