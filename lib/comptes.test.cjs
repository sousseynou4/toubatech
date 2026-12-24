// Contrôle des totaux : node lib/comptes.test.cjs
const assert = require('node:assert/strict');
const { cashMovements, cashTotals, cashEntrySchema } = require('jiti')(__filename)('./comptes.ts');

const inv = (o) => ({ number: 'F', kind: 'invoice', customer_name: 'X', customer_company: null, total_cents: 10000, paid_at: null, payment_method: null, invoice_payments: [], ...o });
const pay = (paid_at, amount_cents) => ({ paid_at, amount_cents, method: 'Espèces' });
const entry = (o) => ({ id: 'e', kind: 'expense', entry_date: '2026-12-05', label: 'Écran', category: 'Pièces détachées', amount_cents: 2500, method: 'Espèces', ...o });

const movements = cashMovements(
  [
    inv({ number: 'F1', invoice_payments: [pay('2026-11-30', 4000), pay('2026-12-02', 6000)] }), // payée sur deux mois
    inv({ number: 'F2' }), // impayée : ne compte pas
    inv({ number: 'F3', paid_at: '2026-12-03', payment_method: 'Chèque' }), // payée sans détail
    inv({ number: 'AV1', kind: 'credit_note', total_cents: -10000, invoice_payments: [pay('2026-12-04', 1000)] }), // remboursement
  ],
  [entry(), entry({ id: 'i', kind: 'income', category: 'Réparation', amount_cents: 3000 }), entry({ id: 'old', entry_date: '2025-12-31', amount_cents: 999 })]
);
assert.deepEqual(cashTotals(movements, '2026-12'), { income: 6000 + 10000 - 1000 + 3000, expense: 2500, left: 15500 });
assert.deepEqual(cashTotals(movements, '2026-11'), { income: 4000, expense: 0, left: 4000 });
assert.equal(cashTotals(movements, '2026').income, 22000);
assert.equal(cashTotals(movements, '2025').expense, 999);

const ok = (o) => { const { id, ...e } = entry(o); return cashEntrySchema.safeParse(e).success; };
assert.equal(ok(), true);
assert.equal(ok({ amount_cents: 0 }), false);
assert.equal(ok({ entry_date: '2999-01-01' }), false);
assert.equal(ok({ entry_date: '0026-12-05' }), false);
assert.equal(ok({ kind: 'income' }), false); // catégorie de dépense sur un encaissement
console.log('comptes : ok');
