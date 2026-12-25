'use client';

import { useState, type PointerEvent } from 'react';

/** Signature au doigt ou à la souris. Laissée vide, la zone se signe au stylo sur la fiche imprimée. */
export function SignaturePad() {
  // Un tracé vectoriel, pas une image : net sur papier et imprimé par tous les navigateurs.
  const [path, setPath] = useState('');

  function draw(e: PointerEvent<SVGSVGElement>) {
    if (e.buttons !== 1) return;
    const box = e.currentTarget.getBoundingClientRect();
    const scale = 400 / box.width;
    const point = [e.clientX - box.left, e.clientY - box.top].map((v) => (v * scale).toFixed(1)).join(' ');
    const start = e.type === 'pointerdown';
    if (start) e.currentTarget.setPointerCapture(e.pointerId);
    setPath((d) => d + (start ? `M${point}l0 0` : `L${point}`));
  }

  return (
    <div>
      <svg
        viewBox="0 0 400 110"
        role="img"
        aria-label="Zone de signature du client"
        onPointerDown={draw}
        onPointerMove={draw}
        className="block w-full cursor-crosshair touch-none rounded-lg border border-ink/40 text-ink"
      >
        <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <button type="button" onClick={() => setPath('')} className="mt-2 rounded-full border border-ink/20 px-3 py-2 text-xs text-ink print:hidden">
        Effacer la signature
      </button>
    </div>
  );
}
