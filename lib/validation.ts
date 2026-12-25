import { z } from 'zod';
import { travelCents, type TravelZone } from './deplacement';

/**
 * Server-side validation schema. Mirrors the client-side form types
 * but is the source of truth — never trust the client.
 */
export const diagnosticSchema = z.object({
  device: z.enum(['smartphone', 'tablette', 'pc-portable', 'console', 'autre']),
  brand: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(120),
  // Couleur et commune : obligatoires dans le formulaire, facultatives ici.
  // Une page ouverte avant leur ajout ne les envoie pas : sa demande doit passer quand même.
  color: z.string().trim().max(40).optional().default(''),
  problems: z
    .array(z.enum(['ecran', 'vitre-arriere', 'batterie', 'charge', 'oxydation', 'micro-soudure', 'logiciel', 'autre']))
    .min(1, 'Au moins un problème doit être sélectionné')
    .max(8),
  problemDetails: z.string().max(2000).optional().default(''),
  incident: z.enum(['chute', 'eau', 'reparation-anterieure', 'aucun']),
  incidentDetails: z.string().max(2000).optional().default(''),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email('Email invalide').max(160),
  phone: z.string().trim().min(8).max(30),
  pickup: z.enum(['siege', 'point-relais', 'domicile']),
  city: z.string().trim().max(80).optional().default(''),
  preferredDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date au format YYYY-MM-DD attendu')
    .optional()
    .or(z.literal('')),
  preferredTime: z.string().max(40).optional().default(''),
  consent: z.literal(true, {
    errorMap: () => ({ message: 'Le consentement RGPD est requis' }),
  }),
  // Origine de la visite : illisible, elle est ignorée, jamais une raison de perdre la demande.
  source: z.string().trim().max(200).catch(''),
});

export type DiagnosticPayload = z.infer<typeof diagnosticSchema>;

/** Demande saisie dans l'admin (appel, passage à l'atelier) : email facultatif, origine demandée au client. */
export const manualRequestSchema = diagnosticSchema.omit({ consent: true, preferredDate: true, preferredTime: true }).extend({
  email: diagnosticSchema.shape.email.or(z.literal('')),
  source: z.string().trim().min(1, "Indiquez l'origine du client").max(200),
  status: z.enum(['received', 'approved', 'completed']),
  priceCents: z.number().int().min(0).max(10_000_000).nullable(),
});

/** Colonnes communes à une demande du site et à une demande saisie dans l'admin. */
export function requestRow(data: Omit<DiagnosticPayload, 'consent' | 'preferredDate' | 'preferredTime'>, zones: TravelZone[]) {
  const city = data.pickup === 'domicile' ? data.city : '';
  return {
    reference: generateReference(),
    device: data.device,
    brand: data.brand,
    model: data.model,
    color: data.color || null,
    problems: data.problems,
    problem_details: data.problemDetails,
    incident: data.incident,
    incident_details: data.incidentDetails,
    full_name: data.fullName,
    email: data.email,
    phone: data.phone,
    pickup: data.pickup,
    city: city || null,
    travel_cents: travelCents(zones, city), // figé à la demande : la grille pourra changer
    source: data.source || 'web',
  };
}

/** Generate a human-readable reference: TT-YYMMDD-XXXX */
export function generateReference(): string {
  const date = new Date();
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  // 4 alphanumeric chars, ambiguous chars (0/O, 1/I/L) avoided
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `TT-${yy}${mm}${dd}-${suffix}`;
}
