import type { Metadata } from 'next';
import Link from 'next/link';
import { Check, Phone } from 'lucide-react';
import { HomeBooking } from '@/components/diagnostic/HomeBooking';
import { GoogleRating } from '@/components/home/GoogleRating';
import { TravelGrid } from '@/components/home/TravelGrid';
import { Section } from '@/components/ui/Section';
import { HOME_DELAY, travelFacts } from '@/lib/deplacement';
import { BUSINESS, SITE_URL } from '@/lib/site';
import { readPrices, readZones } from '@/lib/tarifs';
import { OFFER, type FAQItem } from '../reparation/data';
import { FAQAccordion } from '../reparation/FAQAccordion';

const TITLE = 'Réparation de téléphone à domicile à Lorient';
const describe = ({ from, where }: ReturnType<typeof travelFacts>) =>
  `Écran, batterie ou charge : le technicien vient chez vous ${HOME_DELAY}, ${where}. Prix total en ligne, déplacement dès ${from}, garantie 12 mois.`;

export async function generateMetadata(): Promise<Metadata> {
  const description = describe(travelFacts(await readZones()));
  return {
    title: TITLE,
    description,
    alternates: { canonical: '/reparation-a-domicile' },
    openGraph: { title: `Votre téléphone réparé chez vous, ${HOME_DELAY}`, description, url: '/reparation-a-domicile' },
  };
}

const STEPS = [
  { title: 'Vous voyez le prix', text: "Modèle, panne, commune : le prix total s'affiche, déplacement compris. S'il manque pour votre modèle, vous le recevez avant la visite." },
  { title: 'Vous acceptez par message', text: "Nous confirmons le prix et l'heure par email ou SMS. Vous répondez « J'accepte »." },
  { title: 'Le technicien répare chez vous', text: 'Il remplace la pièce et teste le téléphone avec vous. Vous payez à la fin.' },
];

const PLACES = [
  { title: 'Chez vous', items: ['Écran cassé', 'Batterie faible', 'Téléphone qui ne charge plus'] },
  {
    title: "À l'atelier de Lorient",
    items: ['Vitre arrière cassée', "Contact avec l'eau", 'Carte mère', 'Données perdues', 'Tablettes, ordinateurs et consoles'],
  },
];

const FAQ: FAQItem[] = [
  {
    question: `Venez-vous vraiment ${HOME_DELAY} ?`,
    answer:
      'Oui, du lundi au samedi sauf jours fériés, dès que vous acceptez le prix et si nous avons la pièce. Si elle doit être commandée, nous vous donnons la date avant de venir.',
  },
  {
    question: 'Quand est-ce que je paie ?',
    answer: 'À la fin, une fois le téléphone réparé et testé avec vous. Rien à payer avant.',
  },
  {
    question: 'Que faut-il préparer ?',
    answer:
      'Une table, une prise et votre code de déverrouillage pour tester le téléphone. Sauvegardez vos données avant la visite si vous le pouvez.',
  },
  {
    question: 'Et si la réparation est impossible chez moi ?',
    answer:
      "Vous ne payez que le déplacement. Si l'atelier peut réparer le téléphone, nous vous proposons un nouveau prix, et il ne part qu'avec votre accord.",
  },
  {
    question: 'La réparation est-elle garantie ?',
    answer: "Oui, 12 mois, pièce et main-d'œuvre, comme à l'atelier.",
  },
];

export default async function HomeRepairPage() {
  const zones = await readZones();
  const travel = travelFacts(zones);
  const towns = zones.flatMap((zone) => zone.towns);
  const faq = [
    {
      question: 'Dans quelles communes venez-vous ?',
      answer: `À ${towns.join(', ')}. Plus loin, demandez-nous : le déplacement est chiffré dans le devis.`,
    },
    ...FAQ,
  ];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name: TITLE,
        serviceType: 'Réparation de téléphone à domicile',
        description: describe(travel),
        url: `${SITE_URL}/reparation-a-domicile`,
        provider: { '@id': `${SITE_URL}/#business` },
        areaServed: towns.map((name) => ({ '@type': 'City', name })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
    ],
  };
  const facts = ["Garantie 12 mois, pièce et main-d'œuvre", 'Vous payez une fois le téléphone réparé', `${OFFER.label}, demandée avant la visite`];

  return (
    <>
      <section className="relative">
        <div className="absolute inset-0 gradient-mesh" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl gap-x-16 gap-y-7 px-5 pb-16 pt-6 md:px-8 md:pb-24 md:pt-14 lg:grid-cols-[1.15fr_1fr] lg:grid-rows-[auto_1fr]">
          <div>
            <h1>
              <span className="block text-[15px] font-medium text-emerald-600">{TITLE}</span>{' '}
              <span className="mt-2 block text-hero text-ink lg:mt-4">
                <span className="block [text-wrap:balance]">Votre téléphone réparé chez vous,</span>{' '}
                <span className="block text-emerald">{HOME_DELAY}.</span>
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-ink-500 lg:mt-6">
              Le technicien vient avec la pièce et répare devant vous.
            </p>
          </div>
          <div className="lg:row-span-2">
            <HomeBooking prices={await readPrices()} zones={zones} />
          </div>
          <div>
            <GoogleRating className="mb-3" />
            <a href={`tel:${BUSINESS.telephone}`} className="inline-flex min-h-11 items-center gap-2.5 text-[17px] font-medium text-ink underline underline-offset-4">
              <Phone className="h-4 w-4 flex-shrink-0" aria-hidden="true" /> Plus rapide : {BUSINESS.telephoneDisplay}
            </a>
            <ul className="mt-4 space-y-2.5">
              {facts.map((fact) => (
                <li key={fact} className="flex items-start gap-2.5 text-[15px] text-ink">
                  <Check className="mt-1 h-4 w-4 flex-shrink-0 text-emerald" strokeWidth={2.5} aria-hidden="true" />
                  {fact}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Section className="border-t border-ink/8 bg-bone">
        <h2 className="text-hero text-ink">Comment ça se passe</h2>
        <ol className="mt-10 grid gap-8 md:mt-14 md:grid-cols-3 md:gap-12">
          {STEPS.map((step, i) => (
            <li key={step.title} className="border-t-2 border-ink pt-5">
              <h3 className="text-h2 text-ink">
                {i + 1}. {step.title}
              </h3>
              <p className="mt-3 text-[16px] leading-relaxed text-ink-500">{step.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="deplacement" className="border-t border-ink/8 bg-mist/30">
        <h2 className="text-hero text-ink">Déplacement&nbsp;: {travel.range}</h2>
        <p className="mt-4 text-[16px] leading-relaxed text-ink-500">Le prix dépend de votre commune.</p>
        <div className="mt-10 md:mt-14">
          <TravelGrid />
        </div>
      </Section>

      <Section className="border-t border-ink/8">
        <h2 className="text-hero text-ink">Chez vous ou à l&apos;atelier&nbsp;?</h2>
        <div className="mt-10 grid gap-10 md:mt-14 md:grid-cols-2 md:gap-16">
          {PLACES.map((place) => (
            <div key={place.title}>
              <h3 className="text-h2 text-ink">{place.title}</h3>
              <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
                {place.items.map((item) => (
                  <li key={item} className="py-3.5 text-[16px] text-ink">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-6 text-[15px] text-ink-500">
          Pour l&apos;atelier,{' '}
          <Link href="/diagnostic" className="text-ink underline underline-offset-4">
            demandez votre prix en ligne
          </Link>
          .
        </p>
      </Section>

      <Section className="border-t border-ink/8 bg-mist/30">
        <h2 className="text-hero text-ink">Vos questions</h2>
        <div className="mt-10 md:mt-14">
          <FAQAccordion items={faq} />
        </div>
      </Section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
