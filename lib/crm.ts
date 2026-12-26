/**
 * Suivi de l'activité : marge d'une réparation, prévision du mois, clients, choses à faire et budget pub.
 * Calculs purs (ni base ni navigateur), contrôlés par lib/crm.test.cjs. Montants en centimes.
 */
import { modelKey, OFFER, sitePrice, type ModelPrices } from '@/app/(public)/reparation/data';
import { cashTotals, type Movement } from './comptes';
import { formatEuros, invoiceState, remainingCents, type InvoicePayment, type InvoiceRow } from './invoice';
import type { DiagnosticStatus } from './labels';

/** SMIC net mensuel (35 h) depuis le 1er décembre 2026 : service-public.gouv.fr, A17008. À changer à chaque hausse. */
export const SMIC_CENTS = 150_194;

/**
 * Cotisations d'une micro-entreprise de réparation : 21,2 % + 0,3 % de formation + 0,48 % de chambre de métiers.
 * shortcut: même taux pour les ventes (12,3 % en réalité), sans ACRE ni versement libératoire ; à séparer si la boutique vend.
 */
export const CHARGES_RATE = 0.2198;

/** Prestations de services : au-delà dans l'année, la TVA est due (autoentrepreneur.urssaf.fr, vérifié le 24/12/2026). */
export const VAT_LIMIT_CENTS = 4_125_000;

/** Ce qu'il reste d'une somme une fois les cotisations et la pièce payées. */
export function leftCents(incomeCents: number, partCents = 0): number {
  return Math.round(incomeCents * (1 - CHARGES_RATE)) - partCents;
}

/* ─────────────────────────────  Prix publics et prix des pièces  ───────────────────────────── */

/** Prix public de toute la demande, remise sur la 2e réparation comprise ; null dès qu'un prix manque. */
export function siteTotalCents(prices: ModelPrices[], brand: string, model: string, problems: string[]): number | null {
  const euros = problems.map((p) => sitePrice(prices, brand, model, p) ?? NaN);
  const sum = euros.reduce((a, b) => a + b, 0);
  if (!euros.length || Number.isNaN(sum)) return null;
  return Math.round((sum - (euros.length > 1 ? OFFER.rate * Math.min(...euros) : 0)) * 100);
}

/** Pannes qui demandent d'acheter une pièce, avec le nom de cette pièce. */
export const PART_LABELS: Record<string, string> = {
  ecran: 'Écran',
  'vitre-arriere': 'Vitre arrière',
  batterie: 'Batterie',
  charge: 'Connecteur de charge',
};

export interface PartPrice {
  id: string;
  supplier: string;
  brand: string;
  model: string;
  problem: string;
  quality: string;
  price_cents: number;
  checked_on: string;
}

/** Pièces relevées chez les fournisseurs pour cette demande, la moins chère d'abord. */
export function partsFor(parts: PartPrice[], brand: string, model: string, problems: string[]): PartPrice[] {
  const key = modelKey(model);
  return parts
    .filter((p) => p.brand === brand && problems.includes(p.problem) && modelKey(p.model) === key)
    .sort((a, b) => a.price_cents - b.price_cents);
}

/** Achat à prévoir, au prix le plus bas relevé ; null si une pièce nécessaire n'a pas encore de prix, ou si « autre » ne dit pas laquelle. */
export function partCostCents(parts: PartPrice[], brand: string, model: string, problems: string[]): number | null {
  const found = partsFor(parts, brand, model, problems);
  const costs = problems.filter((p) => p in PART_LABELS || p === 'autre').map((p) => found.find((f) => f.problem === p)?.price_cents ?? NaN);
  const sum = costs.reduce((a, b) => a + b, 0);
  return Number.isNaN(sum) ? null : sum;
}

/** Réparation moyenne : vos prix publics et la pièce la moins chère relevée pour chacun. */
export function typicalRepair(parts: PartPrice[], prices: ModelPrices[]): { price: number; part: number; count: number } {
  const jobs = new Map(parts.map((p) => [`${p.brand}/${modelKey(p.model)}/${p.problem}`, p]));
  let price = 0;
  let part = 0;
  let count = 0;
  for (const { brand, model, problem } of jobs.values()) {
    const euros = sitePrice(prices, brand, model, problem);
    if (euros === null) continue;
    price += euros * 100;
    part += partCostCents(parts, brand, model, [problem]) ?? 0;
    count++;
  }
  return count ? { price: Math.round(price / count), part: Math.round(part / count), count } : { price: 0, part: 0, count };
}

/* ─────────────────────────────  Demandes et factures  ───────────────────────────── */

export interface CrmRequest {
  id: string;
  reference: string;
  status: DiagnosticStatus;
  device: string;
  brand: string;
  model: string;
  problems: string[];
  full_name: string;
  phone: string;
  email: string;
  city: string | null;
  source: string | null;
  created_at: string;
  updated_at: string;
  price_cents: number | null;
  travel_cents: number | null;
  part_cost_cents: number | null;
}

export type CrmInvoice = Pick<
  InvoiceRow,
  | 'id' | 'number' | 'kind' | 'credit_note_for' | 'due_date' | 'customer_name' | 'customer_company' | 'customer_phone'
  | 'customer_email' | 'diagnostic_reference' | 'total_cents' | 'paid_at' | 'payment_method'
> & { invoice_payments: InvoicePayment[] };

const DAY = 86_400_000;
export const daysSince = (iso: string, now = Date.now()) => Math.floor((now - Date.parse(iso)) / DAY);

const WAITING: DiagnosticStatus[] = ['received', 'analyzing', 'quoted'];
/** Pièce déjà achetée : elle est dans vos dépenses, on ne la compte pas deux fois. */
const PART_BOUGHT: DiagnosticStatus[] = ['in_progress', 'testing', 'ready'];
const WON: DiagnosticStatus[] = ['approved', ...PART_BOUGHT, 'completed'];
export const isWon = (r: Pick<CrmRequest, 'status'>) => WON.includes(r.status);

/** Sans réponse depuis 30 jours : la demande est considérée comme perdue. */
const isStale = (r: CrmRequest, now: number) => WAITING.includes(r.status) && daysSince(r.updated_at, now) > 30;

/** Factures valables, avec ce qu'il reste à payer. Ni avoirs, ni factures annulées par un avoir. */
export function liveInvoices(invoices: CrmInvoice[], today: string) {
  const credited = new Set(invoices.map((i) => i.credit_note_for).filter(Boolean));
  return invoices
    .filter((i) => i.kind === 'invoice' && !credited.has(i.id))
    .map((i) => ({ ...i, owed: remainingCents(i), late: invoiceState(i, false, today) === 'overdue' }));
}

/** Part des demandes qui deviennent des réparations ; une sur deux tant que moins de 10 sont tranchées. */
export function winRate(requests: CrmRequest[], now: number): { rate: number; measured: boolean } {
  const won = requests.filter(isWon).length;
  const lost = requests.filter((r) => r.status === 'cancelled' || isStale(r, now)).length;
  return won + lost < 10 ? { rate: 0.5, measured: false } : { rate: won / (won + lost), measured: true };
}

/* ─────────────────────────────  Prévision du mois  ───────────────────────────── */

export interface CrmData {
  requests: CrmRequest[];
  invoices: CrmInvoice[];
  movements: Movement[];
  parts: PartPrice[];
  prices: ModelPrices[];
}

/** Compte du mois et ce qui devrait encore arriver : factures impayées, travaux acceptés, devis en attente. */
export function monthForecast({ requests, invoices, movements, parts, prices }: CrmData, today: string, now = Date.now()) {
  const month = today.slice(0, 7);
  const collected = cashTotals(movements, month).income;
  // Les cotisations sont calculées ici : leur paiement saisi en dépense compterait double.
  const spent = cashTotals(movements.filter((m) => m.category !== 'URSSAF et impôts'), month).expense;
  const live = liveInvoices(invoices, today);
  const owed = live.reduce((sum, i) => sum + i.owed, 0);
  const invoiced = new Set(live.map((i) => i.diagnostic_reference));
  const { rate, measured } = winRate(requests, now);

  const accepted = { count: 0, income: 0, left: 0 };
  const waiting = { count: 0, income: 0, left: 0 };
  let unpriced = 0;
  /** Pièce à acheter au coût inconnu : comptée 0 €, donc à signaler. */
  const uncosted: CrmRequest[] = [];
  for (const r of requests) {
    if (invoiced.has(r.reference) || r.status === 'completed' || r.status === 'cancelled' || isStale(r, now)) continue;
    const price = r.price_cents ?? siteTotalCents(prices, r.brand, r.model, r.problems);
    if (price === null) {
      unpriced++;
      continue;
    }
    const income = price + (r.travel_cents ?? 0);
    const part = PART_BOUGHT.includes(r.status) ? 0 : r.part_cost_cents ?? partCostCents(parts, r.brand, r.model, r.problems);
    if (part === null) uncosted.push(r);
    const [group, weight] = WAITING.includes(r.status) ? [waiting, rate] : [accepted, 1];
    group.count++;
    group.income += Math.round(income * weight);
    group.left += Math.round(leftCents(income, part ?? 0) * weight);
  }

  const left = leftCents(collected) - spent;
  return {
    collected,
    charges: collected - leftCents(collected),
    spent,
    left,
    owed,
    accepted,
    waiting,
    unpriced,
    uncosted,
    rate,
    measured,
    income: collected + owed + accepted.income + waiting.income,
    expectedLeft: left + leftCents(owed) + accepted.left + waiting.left,
  };
}

/** Prix et pièce d'une réparation moyenne : vos 90 derniers jours, ou la grille du site tant qu'il y a moins de 5 dossiers complets. */
export function averageRepair(requests: CrmRequest[], parts: PartPrice[], prices: ModelPrices[], now = Date.now()) {
  const done = requests.filter((r) => isWon(r) && r.price_cents !== null && r.part_cost_cents !== null && daysSince(r.created_at, now) <= 90);
  if (done.length < 5) return { ...typicalRepair(parts, prices), measured: false };
  const mean = (pick: (r: CrmRequest) => number) => Math.round(done.reduce((sum, r) => sum + pick(r), 0) / done.length);
  return { price: mean((r) => r.price_cents!), part: mean((r) => r.part_cost_cents!), count: done.length, measured: true };
}

/** Réparations obtenues sur les 30 derniers jours. */
export function recentRepairs(requests: CrmRequest[], now = Date.now()): number {
  return requests.filter((r) => isWon(r) && daysSince(r.created_at, now) <= 30).length;
}

/** Frais qui reviennent chaque mois, saisis dans Comptes sur les 30 derniers jours. */
export function monthlyCosts(movements: Movement[], now = Date.now()): number {
  const since = new Date(now - 30 * DAY).toISOString().slice(0, 10);
  const kinds = ['Loyer et charges', 'Assurance', 'Téléphone et internet', 'Transport'];
  return movements.filter((m) => kinds.includes(m.category) && m.date >= since).reduce((sum, m) => sum + m.cents, 0);
}

/* ─────────────────────────────  Budget pub  ───────────────────────────── */

/** Un mois type, d'après le nombre de réparations et la pub dépensée. */
export function scenario(repairs: number, ads: number, job: { price: number; part: number }, fixed: number) {
  const income = repairs * job.price;
  const parts = repairs * job.part;
  const charges = income - leftCents(income);
  return { repairs, income, charges, parts, ads, fixed, left: income - charges - parts - ads - fixed };
}

/**
 * Réparations et budget pub pour atteindre un revenu net.
 * `margin` : ce que rapporte une réparation. `repairs` : celles que vous faites déjà sans pub.
 * null si un client coûte autant qu'il rapporte : aucun budget n'y arrive.
 */
export function adPlan({ target, fixed, margin, repairs, clientCost }: Record<'target' | 'fixed' | 'margin' | 'repairs' | 'clientCost', number>) {
  if (margin <= 0) return null;
  const withoutAds = Math.ceil((target + fixed) / margin);
  if (repairs >= withoutAds) return { needed: withoutAds, missing: 0, budget: 0 };
  if (margin <= clientCost) return null;
  const needed = Math.ceil((target + fixed - repairs * clientCost) / (margin - clientCost));
  return { needed, missing: needed - repairs, budget: (needed - repairs) * clientCost };
}

/**
 * Même objectif une fois la TVA due ; undefined tant que le chiffre d'affaires annuel reste sous la limite.
 * Le client paie le même prix, un sixième part à l'État ; la TVA de la pièce et de la pub se récupère : tout est divisé par 1,2.
 */
export function vatPlan(goal: Parameters<typeof adPlan>[0], needed: number, priceCents: number) {
  if (needed * priceCents * 12 <= VAT_LIMIT_CENTS) return undefined;
  const plan = adPlan({ ...goal, margin: goal.margin / 1.2, clientCost: goal.clientCost / 1.2 });
  return plan && { ...plan, budget: plan.missing * goal.clientCost };
}

/** Liens de campagne (« meta / paid_social… ») et origine « Publicité… » notée à la main. */
export const isAd = (source: string | null) => /paid|\bpub/i.test(source ?? '');

/** Pub des 30 derniers jours : dépense saisie dans Comptes, demandes et clients venus d'une publicité. */
export function adResults(requests: CrmRequest[], movements: Movement[], now = Date.now()) {
  const since = new Date(now - 30 * DAY).toISOString().slice(0, 10);
  const spent = movements.filter((m) => m.category === 'Publicité' && m.date >= since).reduce((sum, m) => sum + m.cents, 0);
  const asked = requests.filter((r) => isAd(r.source) && r.created_at.slice(0, 10) >= since);
  const clients = asked.filter(isWon).length;
  return { spent, asked: asked.length, clients, clientCost: clients ? Math.round(spent / clients) : null };
}

/* ─────────────────────────────  À faire  ───────────────────────────── */

export interface Todo {
  key: string;
  action: string;
  detail: string;
  href: string;
}

/** Ce qui attend une action, le plus rentable d'abord. */
export function todoList({ requests, invoices }: Pick<CrmData, 'requests' | 'invoices'>, today: string, now = Date.now()): Todo[] {
  const live = liveInvoices(invoices, today);
  const invoiced = new Set(live.map((i) => i.diagnostic_reference));
  const ago = (iso: string) => {
    const days = daysSince(iso, now);
    return days < 1 ? "aujourd'hui" : days === 1 ? 'hier' : `il y a ${days} jours`;
  };
  const ask = (test: (r: CrmRequest) => boolean, action: string, when: (r: CrmRequest) => string) =>
    requests.filter(test).map((r) => ({
      key: r.reference,
      action,
      detail: `${r.full_name} · ${r.brand} ${r.model} · ${when(r)}`,
      href: `/admin/${r.reference}`,
    }));

  return [
    ...ask((r) => ['received', 'analyzing'].includes(r.status) && !isStale(r, now), 'Envoyer un prix', (r) => `demande reçue ${ago(r.created_at)}`),
    ...ask((r) => r.status === 'approved', 'Faire la réparation', () => 'devis accepté'),
    ...ask((r) => r.status === 'ready', 'Rendre le téléphone', () => 'réparation prête'),
    ...ask((r) => r.status === 'completed' && !invoiced.has(r.reference), 'Faire la facture', () => 'réparation terminée'),
    ...live
      .filter((i) => i.late)
      .map((i) => ({
        key: i.number,
        action: 'Réclamer le paiement',
        detail: `${i.customer_company ?? i.customer_name} · ${formatEuros(i.owed)} · ${i.number}`,
        href: `/admin/factures/${i.number}`,
      })),
    ...ask((r) => r.status === 'quoted' && !isStale(r, now) && daysSince(r.updated_at, now) >= 2, 'Relancer', (r) => `devis envoyé ${ago(r.updated_at)}`),
  ];
}

/* ─────────────────────────────  Clients  ───────────────────────────── */

/** « 07 82 93 56 66 », « +33 (0)7 82… », « 0033 7 82… » → « 0782935666 » */
export function phoneKey(phone: string | null): string {
  const digits = (phone ?? '').replace(/\D/g, '').replace(/^(?:0033|33)0?(?=\d{9}$)/, '0');
  return digits.length >= 9 ? digits : '';
}

export interface Client {
  name: string;
  phone: string;
  email: string;
  city: string;
  references: string[];
  invoices: string[];
  billed: number;
  owed: number;
}

/** Une fiche par personne, reconnue à son téléphone ou à son email. `requests` : de la plus récente à la plus ancienne. */
export function groupClients(requests: CrmRequest[], invoices: CrmInvoice[], today: string): Client[] {
  const clients: Client[] = [];
  const index = new Map<string, Client>();
  const find = (name: string, phone: string | null, email: string | null, reference?: string | null) => {
    const mail = (email ?? '').trim().toLowerCase();
    const keys = [reference ?? '', phoneKey(phone), mail].filter(Boolean);
    let client = keys.map((k) => index.get(k)).find(Boolean);
    if (!client) {
      client = { name, phone: '', email: '', city: '', references: [], invoices: [], billed: 0, owed: 0 };
      clients.push(client);
    }
    client.phone ||= phone ?? '';
    client.email ||= mail;
    for (const k of keys) if (!index.has(k)) index.set(k, client);
    return client;
  };

  for (const r of requests) {
    const client = find(r.full_name, r.phone, r.email, r.reference);
    client.city ||= r.city ?? '';
    client.references.push(r.reference);
  }
  for (const i of liveInvoices(invoices, today)) {
    const client = find(i.customer_company ?? i.customer_name, i.customer_phone, i.customer_email, i.diagnostic_reference);
    client.invoices.push(i.number);
    client.billed += i.total_cents;
    client.owed += i.owed;
  }
  return clients;
}
