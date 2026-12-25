'use client';

import { Printer } from 'lucide-react';

/** Ouvre l'impression du navigateur : papier ou « Enregistrer en PDF ». */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-bone transition-colors hover:bg-ink-700"
    >
      <Printer className="h-4 w-4" aria-hidden="true" /> Imprimer / PDF
    </button>
  );
}
