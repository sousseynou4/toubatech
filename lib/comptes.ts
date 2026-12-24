/**
 * Comptes — sommes encaissées et dépenses.
 * Partagé par le formulaire (navigateur), l'API et la page /admin/comptes.
 */
import { z } from 'zod';
import { PAYMENT_METHODS, paymentsOf, todayParis, type InvoicePayment, type InvoiceRow } from './invoice';

export type CashKind = 'income' | 'expense';

export const CATEGORIES: Record<CashKind, string[]> = {
  expense: ['Pièces détachées', 'Loyer et charges', 'Matériel et outillage', 'Publicité', 'Téléphone et internet', 'Assurance', 'Transport', 'URSSAF et impôts', 'Autre dépense'],
  // Réparations et ventes séparées : la micro-entreprise les déclare séparément.
  income: ['Réparation', 'Vente de téléphone', "Vente d'accessoires", 'Autre encaissement'],
};

export const CASH_METHODS = [...PAYMENT_METHODS, 'Prélèvement'];

export const cashEntrySchema = z
  .object({
    kind: z.enum(['income', 'expense']),
    entry_date: z
      .string()
      .date('Date invalide')
      .refine((d) => d >= '2020-01-01' && d <= todayParis(), 'Vérifiez la date : elle ne peut pas être dans le futur'),
    label: z.string().trim().min(1, 'Indiquez un détail').max(200),
    category: z.string(),
    amount_cents: z.number().int().positive('Le montant doit être supérieur à 0').max(100_000_000),
    method: z.string().refine((m) => CASH_METHODS.includes(m), 'Mode de paiement inconnu'),
  })
  .refine((e) => CATEGORIES[e.kind].includes(e.category), { message: 'Catégorie inconnue', path: ['category'] });

export type CashEntryRow = z.infer<typeof cashEntrySchema> & { id: string };

/** Une ligne des comptes. `cents` est négatif pour un remboursement au client (avoir). */
export interface Movement {
  key: string;
  kind: CashKind;
  date: string;
  label: string;
  category: string;
  method: string;
  cents: number;
  invoiceNumber?: string;
  entryId?: string;
}

export type InvoiceForCash = Pick<
  InvoiceRow,
  'number' | 'kind' | 'customer_name' | 'customer_company' | 'total_cents' | 'paid_at' | 'payment_method'
> & { invoice_payments: InvoicePayment[] };

/** Règlements des factures + saisies manuelles, du plus récent au plus ancien. */
export function cashMovements(invoices: InvoiceForCash[], entries: CashEntryRow[]): Movement[] {
  const fromInvoices = invoices.flatMap((inv) =>
    paymentsOf(inv).map((p, i): Movement => {
      const refund = inv.kind === 'credit_note';
      return {
        key: `${inv.number}-${i}`,
        kind: 'income',
        date: p.paid_at,
        label: inv.customer_company ?? inv.customer_name,
        category: refund ? 'Remboursement' : 'Facture',
        method: p.method,
        cents: refund ? -p.amount_cents : p.amount_cents,
        invoiceNumber: inv.number,
      };
    })
  );
  const manual = entries.map((e): Movement => ({
    key: e.id,
    kind: e.kind,
    date: e.entry_date,
    label: e.label,
    category: e.category,
    method: e.method,
    cents: e.amount_cents,
    entryId: e.id,
  }));
  return [...fromInvoices, ...manual].sort((a, b) => b.date.localeCompare(a.date));
}

/** Totaux d'une période : `period` vaut « 2026 » ou « 2026-12 ». */
export function cashTotals(movements: Movement[], period: string) {
  let income = 0;
  let expense = 0;
  for (const m of movements) {
    if (!m.date.startsWith(period)) continue;
    if (m.kind === 'income') income += m.cents;
    else expense += m.cents;
  }
  return { income, expense, left: income - expense };
}

/** « 2026-12 » → « Décembre 2026 » */
export function monthName(month: string, withYear = true): string {
  const name = new Intl.DateTimeFormat('fr-FR', { month: 'long', ...(withYear && { year: 'numeric' }), timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
  return name.charAt(0).toUpperCase() + name.slice(1);
}
