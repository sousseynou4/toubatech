'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Plus } from 'lucide-react';
import { eurosToCents } from '@/lib/invoice';
import { CASH_METHODS, CATEGORIES, type CashKind } from '@/lib/comptes';

const KINDS: { value: CashKind; label: string }[] = [
  { value: 'expense', label: 'Dépense' },
  { value: 'income', label: 'Somme encaissée' },
];

export function CashEntryForm({ today }: { today: string }) {
  const router = useRouter();
  const [kind, setKind] = useState<CashKind>('expense');
  const [category, setCategory] = useState(CATEGORIES.expense[0]);
  const [date, setDate] = useState(today);
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState('');
  const [method, setMethod] = useState(CASH_METHODS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function changeKind(next: CashKind) {
    setKind(next);
    setCategory(CATEGORIES[next][0]);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const cents = eurosToCents(amount);
    if (!(cents > 0)) return setError('Indiquez un montant, par exemple 24,90.');
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/cash-entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, category, entry_date: date, amount_cents: cents, label, method }),
      });
      const json = await res.json().catch(() => ({}));
      if (!json.ok) throw new Error(json?.error?.message || "La ligne n'a pas été enregistrée.");
      setAmount('');
      setLabel('');
      // Afficher le mois de la ligne ajoutée, sinon elle semblerait perdue.
      router.push(`/admin/comptes?mois=${date.slice(0, 7)}`, { scroll: false });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setBusy(false);
    }
  }

  const field = 'mt-1 block w-full rounded-lg border border-ink/12 bg-bone px-3 py-2.5 text-base text-ink sm:text-sm';

  return (
    <form onSubmit={submit} className="rounded-2xl border border-ink/10 bg-bone p-5 md:p-6">
      <fieldset>
        <legend className="text-[15px] font-medium tracking-tight text-ink">Ajouter une ligne</legend>
        <div className="mt-3 inline-flex rounded-full border border-ink/12 p-1">
          {KINDS.map((k) => (
            <label key={k.value} className="cursor-pointer">
              <input type="radio" name="kind" checked={kind === k.value} onChange={() => changeKind(k.value)} className="peer sr-only" />
              <span className="block rounded-full px-4 py-2 text-sm text-ink-500 peer-checked:bg-ink peer-checked:text-bone peer-focus-visible:ring-2 peer-focus-visible:ring-emerald">
                {k.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <label className="text-xs text-ink-500">
          Montant (€)
          <input required value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="24,90" className={field} />
        </label>
        <label className="text-xs text-ink-500">
          Date
          <input required type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} className={field} />
        </label>
        <label className="col-span-2 text-xs text-ink-500">
          Détail
          <input
            required
            maxLength={200}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={kind === 'expense' ? 'Écran iPhone 13, fournisseur' : 'Batterie iPhone 12, nom du client'}
            className={field}
          />
        </label>
        <label className="text-xs text-ink-500">
          Catégorie
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
            {CATEGORIES[kind].map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="text-xs text-ink-500">
          Mode
          <select value={method} onChange={(e) => setMethod(e.target.value)} className={field}>
            {CASH_METHODS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-2.5 text-sm font-medium text-bone transition-colors hover:bg-emerald-500 disabled:opacity-50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Enregistrer
        </button>
        {kind === 'income' && (
          <p className="text-xs text-ink-500">Seulement les sommes sans facture : les factures réglées sont déjà comptées.</p>
        )}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    </form>
  );
}
