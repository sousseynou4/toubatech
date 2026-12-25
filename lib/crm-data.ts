import { cashMovements, type CashEntryRow } from './comptes';
import type { CrmData, CrmInvoice, CrmRequest, PartPrice } from './crm';
import { getServerSupabase, readAll } from './supabase';
import { readPrices } from './tarifs';

/** Tout ce que lisent le tableau de bord, les clients et les prévisions. Lève une erreur si une lecture échoue. */
export async function readCrm(): Promise<CrmData> {
  const db = getServerSupabase();
  const [requests, invoices, entries, parts, prices] = await Promise.all([
    readAll<CrmRequest>((from, to) =>
      db
        .from('diagnostics')
        .select('id, reference, status, device, brand, model, problems, full_name, phone, email, city, source, created_at, updated_at, price_cents, travel_cents, part_cost_cents')
        .order('created_at', { ascending: false })
        .order('id')
        .range(from, to)
    ),
    readAll<CrmInvoice>((from, to) =>
      db
        .from('invoices')
        .select('id, number, kind, credit_note_for, due_date, customer_name, customer_company, customer_phone, customer_email, diagnostic_reference, total_cents, paid_at, payment_method, invoice_payments(paid_at, amount_cents, method)')
        .order('id')
        .range(from, to)
    ),
    readAll<CashEntryRow>((from, to) =>
      db.from('cash_entries').select('id, kind, entry_date, label, category, amount_cents, method').order('id').range(from, to)
    ),
    readAll<PartPrice>((from, to) =>
      db.from('part_prices').select('id, supplier, brand, model, problem, quality, price_cents, checked_on').order('id').range(from, to)
    ),
    readPrices(),
  ]);
  return { requests, invoices, movements: cashMovements(invoices, entries), parts, prices };
}
