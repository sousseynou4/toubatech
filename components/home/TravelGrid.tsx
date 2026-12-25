import { readZones } from '@/lib/tarifs';

/** Frais de déplacement par commune : la même grille que le formulaire. U+2060 évite de couper « Port-Louis » en deux lignes. */
export async function TravelGrid() {
  return (
    <div>
      <ul className="flex flex-wrap gap-px overflow-hidden rounded-3xl border border-ink/10 bg-ink/10">
        {(await readZones()).map((zone) => (
          <li key={zone.euros} className="flex flex-1 basis-full items-baseline gap-5 bg-bone p-5 sm:block sm:basis-2/5 md:p-7 lg:basis-52">
            <p className="whitespace-nowrap text-3xl font-medium tracking-tight text-emerald-600">{zone.euros} €</p>
            <p className="text-[15px] leading-relaxed text-ink sm:mt-3">{zone.towns.join(', ').replaceAll('-', '-\u2060')}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-ink-500">Votre commune n&apos;est pas dans la liste ? Le déplacement est chiffré dans le devis.</p>
    </div>
  );
}
