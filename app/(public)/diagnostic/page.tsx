import type { Metadata } from 'next';
import { Phone } from 'lucide-react';
import { DiagnosticForm } from '@/components/diagnostic/DiagnosticForm';
import { BUSINESS } from '@/lib/site';
import { readZones } from '@/lib/tarifs';

export const metadata: Metadata = {
  title: 'Prix de réparation en ligne, devis gratuit à Lorient',
  description:
    'Décrivez votre panne en 2 étapes et recevez un prix sous 24h ouvrées. Réparation de téléphone, tablette et ordinateur par TOUBA TECH à Lorient. Devis gratuit, sans engagement.',
  alternates: { canonical: '/diagnostic' },
};

export default async function DiagnosticPage() {
  return (
    <section className="relative">
      <div className="absolute inset-x-0 top-0 h-80 gradient-mesh [mask-image:linear-gradient(black,transparent)]" aria-hidden="true" />
      <div className="relative mx-auto max-w-4xl px-5 pb-20 pt-8 md:px-8 md:pb-30 md:pt-16">
        <h1 className="text-hero text-ink">Demandez votre prix</h1>
        <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-ink-500">
          Réponse sous 24h ouvrées, gratuite et sans engagement. Plus rapide par téléphone :{' '}
          <a
            href={`tel:${BUSINESS.telephone}`}
            className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-ink underline underline-offset-4"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            {BUSINESS.telephoneDisplay}
          </a>
        </p>
        <div className="mt-7 md:mt-10">
          <DiagnosticForm zones={await readZones()} />
        </div>
      </div>
    </section>
  );
}
