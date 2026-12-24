'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Trash2 } from 'lucide-react';

export function DeleteEntryButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm(`Supprimer « ${name} » ?\nCette ligne ne pourra pas être récupérée.`)) return;
    setBusy(true);
    const json = await fetch(`/api/admin/cash-entries/${id}`, { method: 'DELETE' })
      .then((r) => r.json())
      .catch(() => ({}));
    setBusy(false);
    if (json.ok) router.refresh();
    else window.alert(json?.error?.message || "La ligne n'a pas été supprimée. Réessayez.");
  }

  return (
    <button type="button" onClick={remove} disabled={busy} aria-label={`Supprimer ${name}`} className="rounded-full p-2.5 text-ink-400 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50">
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
    </button>
  );
}
