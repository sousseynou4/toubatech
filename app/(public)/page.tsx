import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Wrench, Recycle, Cpu, MapPin, Clock, Phone, ShieldCheck } from 'lucide-react';
import { Section, Eyebrow } from '@/components/ui/Section';
import { Button, buttonClass } from '@/components/ui/Button';
import { GoogleRating } from '@/components/home/GoogleRating';
import { HeroDevice } from '@/components/home/HeroDevice';
import { TravelGrid } from '@/components/home/TravelGrid';
import { HOME_DELAY, travelFacts } from '@/lib/deplacement';
import { BUSINESS, FULL_ADDRESS } from '@/lib/site';
import { readPrices, readZones } from '@/lib/tarifs';
import { OFFER, priceCatalogs } from './reparation/data';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <AtHome />
      <ValueProps />
      <ServicesOverview />
      <TrustStrip />
      <FinalCTA />
    </>
  );
}

/* ─────────────────────────────────  HERO  ───────────────────────────────── */
const HERO_PRICES = [
  { label: 'Écran iPhone', title: 'Apple iPhone', problem: 'ecran' },
  { label: 'Batterie iPhone', title: 'Apple iPhone', problem: 'batterie' },
  { label: 'Charge iPhone', title: 'Apple iPhone', problem: 'charge' },
  { label: 'Écran Samsung', title: 'Samsung Galaxy', problem: 'ecran' },
];

async function Hero() {
  const catalogs = priceCatalogs(await readPrices());
  const { from } = travelFacts(await readZones());
  // Un prix retiré de la grille disparaît aussi d'ici.
  const prices = HERO_PRICES.flatMap(({ label, title, problem }) => {
    const price = catalogs.find((c) => c.title === title)?.items.find((i) => i.problem === problem)?.price;
    return price ? [{ label, price }] : [];
  });
  return (
    <section className="relative overflow-hidden">
      {/* Background atmosphere */}
      <div className="absolute inset-0 gradient-mesh" aria-hidden="true" />
      <div className="absolute inset-0 grid-bg opacity-40" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl px-5 pb-20 pt-8 md:px-8 md:pb-30 md:pt-18">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Copy */}
          <div className="lg:col-span-7">
            <h1>
              <span className="block text-[15px] font-medium text-emerald-600">Réparation de téléphone à Lorient</span>{' '}
              <span className="mt-2 block text-hero text-ink md:mt-4">
                Réparé chez vous, <span className="block text-emerald">{HOME_DELAY}.</span>
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-ink-500">
              Écran, batterie, charge : le technicien vient avec la pièce. Déplacement dès&nbsp;{from}, garantie 12&nbsp;mois.
            </p>
            <GoogleRating className="mt-4" />

            <ul className="mt-6 grid max-w-xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ink/10 bg-ink/10 sm:grid-cols-4">
              {prices.map((item) => (
                <li key={item.label} className="bg-bone px-4 py-3">
                  <p className="text-[13px] text-ink-500">{item.label}</p>
                  <p className="mt-0.5 whitespace-nowrap text-ink">
                    <span className="text-xs text-ink-400">dès</span>{' '}
                    <strong className="text-[22px] font-medium tracking-tight">{item.price} €</strong>
                  </p>
                </li>
              ))}
            </ul>

            {/* Sur téléphone, l'appel passe en premier. */}
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
              <Link href="/reparation-a-domicile" className={buttonClass('primary', 'lg')}>
                Faire venir le technicien
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a href={`tel:${BUSINESS.telephone}`} className={buttonClass('emerald', 'lg')}>
                <Phone className="h-4 w-4" aria-hidden="true" />
                Appeler le {BUSINESS.telephoneDisplay}
              </a>
            </div>

            <p className="mt-4 text-sm text-ink-500">
              Vous préférez l&apos;atelier ?{' '}
              <Link href="/diagnostic" className="whitespace-nowrap text-ink underline underline-offset-4">
                Demander mon prix
              </Link>
            </p>

            <p className="mt-6 max-w-xl text-sm leading-relaxed text-ink-500">
              <strong className="font-medium text-emerald-600">{OFFER.label}.</strong> {OFFER.terms}{' '}
              <Link href="/reparation#tarifs" className="whitespace-nowrap text-ink underline underline-offset-4">
                Tous nos prix
              </Link>
            </p>

            {/* Quick info chips */}
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-ink-500">
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-emerald" />
                {FULL_ADDRESS}
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-emerald" />
                Du lundi au samedi, {BUSINESS.hours.label}
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald" />
                Garantie 12 mois
              </span>
            </div>
          </div>

          {/* Visual placeholder — animated repair illustration */}
          <div className="relative lg:col-span-5">
            <HeroVisual />
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[20rem]">
      {/* Téléphone animé : écran cassé → circuits → coche TOUBA TECH (boucle vidéo, même univers que le spot) */}
      <HeroDevice />

      {/* Floating annotations */}
      <Annotation
        position="top-14 -right-2 sm:-right-10"
        icon={<Wrench className="h-3 w-3" />}
        label="Micro-soudure"
      />
      <Annotation
        position="bottom-28 -left-2 sm:-left-10"
        icon={<Recycle className="h-3 w-3" />}
        label="Réemploi"
        emerald
      />
    </div>
  );
}

function Annotation({
  position,
  icon,
  label,
  emerald,
}: {
  position: string;
  icon: React.ReactNode;
  label: string;
  emerald?: boolean;
}) {
  return (
    <div
      className={`absolute ${position} flex items-center gap-2 rounded-full border bg-bone/90 px-3 py-1.5 text-xs shadow-soft backdrop-blur-sm ${
        emerald ? 'border-emerald/20 text-emerald' : 'border-ink/15 text-ink'
      }`}
    >
      {icon}
      <span className="font-mono text-[10px] tracking-[0.15em] uppercase">{label}</span>
    </div>
  );
}

/* ─────────────────────────────────  À DOMICILE  ───────────────────────────────── */
function AtHome() {
  return (
    <Section className="border-t border-ink/8 bg-mist/30">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <h2 className="text-hero text-ink [text-wrap:balance]">Combien pour venir chez vous&nbsp;?</h2>
          <p className="mt-4 text-[16px] leading-relaxed text-ink-500">
            Le prix du déplacement dépend de votre commune. Vous voyez le total en ligne, avant de donner vos coordonnées.
          </p>
        </div>
        <Link href="/reparation-a-domicile" className={buttonClass('primary', 'lg', 'self-start md:self-auto')}>
          Voir mon prix total
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <div className="mt-10">
        <TravelGrid />
      </div>
    </Section>
  );
}

/* ─────────────────────────────────  VALUE PROPS  ───────────────────────────────── */
async function ValueProps() {
  const { range, where } = travelFacts(await readZones());
  const items = [
    {
      number: '01',
      eyebrow: 'Impact environnemental',
      title: 'Réparer évite d\'en fabriquer un neuf',
      description:
        "Un smartphone réparé, c'est une nouvelle vie de plusieurs années pour un appareil dont la production a déjà été réalisée.",
    },
    {
      number: '02',
      eyebrow: 'Service local',
      title: 'À Lorient, et chez vous',
      description: `Le technicien vient ${where}, pour ${range} de déplacement. Vous pouvez aussi passer à l'atelier ou envoyer votre appareil par colis.`,
    },
    {
      number: '03',
      eyebrow: 'Expertise technique',
      title: 'Micro-soudure et désoxydation',
      description:
        'Là où d\'autres déclarent un appareil irréparable, nos techniciens interviennent au composant près sur les cartes mères les plus complexes.',
    },
  ];

  return (
    <Section>
      <Eyebrow>Notre approche</Eyebrow>
      <h2 className="mt-6 max-w-3xl text-hero text-ink">
        Trois engagements concrets pour vos appareils.
      </h2>
      <div className="mt-16 grid gap-px overflow-hidden rounded-3xl bg-ink/8 md:grid-cols-3">
        {items.map((item) => (
          <div key={item.number} className="bg-bone p-8 md:p-10">
            <p className="font-mono text-xs tracking-[0.2em] text-emerald">{item.number}</p>
            <p className="mt-6 font-mono text-[10px] tracking-[0.2em] text-ink-400 uppercase">
              {item.eyebrow}
            </p>
            <h3 className="mt-3 text-h2 text-ink">{item.title}</h3>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-500">{item.description}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

/* ─────────────────────────────────  SERVICES  ───────────────────────────────── */
function ServicesOverview() {
  const services = [
    {
      href: '/reparation',
      icon: Wrench,
      title: 'Réparation',
      description: 'Smartphones, tablettes, consoles, ordinateurs. Diagnostic gratuit, devis sous 24h ouvrées.',
    },
    {
      href: '/boutique',
      icon: Recycle,
      title: 'Reconditionné',
      description: 'iPhone, Galaxy, iPad reconditionnés et garantis 12 mois. Origine traçable.',
    },
    {
      href: '/pieces-detachees',
      icon: Cpu,
      title: 'Pièces détachées',
      description: 'Catalogue pour particuliers et pros. Écrans, batteries, connecteurs, cartes mères.',
    },
  ];

  return (
    <Section className="border-t border-ink/8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Eyebrow>Services</Eyebrow>
          <h2 className="mt-6 text-hero text-ink">Trois pôles. Une exigence.</h2>
        </div>
        <Link
          href="/reparation"
          className="inline-flex items-center gap-1.5 self-start text-sm text-ink-600 transition-colors hover:text-ink"
        >
          Découvrir tous les services
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {services.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="group relative overflow-hidden rounded-3xl border border-ink/10 bg-bone p-8 transition-all hover:border-ink/25 hover:shadow-lift"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink/5 text-ink transition-colors group-hover:bg-ink group-hover:text-bone">
              <s.icon className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <h3 className="mt-6 text-h2 text-ink">{s.title}</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-500">{s.description}</p>
            <div className="mt-8 inline-flex items-center gap-1.5 text-sm text-ink transition-transform group-hover:translate-x-0.5">
              Explorer
              <ArrowUpRight className="h-3.5 w-3.5" />
            </div>
          </Link>
        ))}
      </div>
    </Section>
  );
}

/* ─────────────────────────────────  TRUST  ───────────────────────────────── */
function TrustStrip() {
  const stats = [
    { value: '0 €', label: 'Diagnostic et devis' },
    { value: '< 24h', label: 'Réponse, en jours ouvrés' },
    { value: '< 2h', label: 'Écran ou batterie, à l\'atelier' },
    { value: '12 mois', label: 'Garantie pièces et main-d\'œuvre' },
  ];
  return (
    <Section className="border-t border-ink/8 bg-ink text-bone">
      <div className="grid gap-y-10 sm:grid-cols-2 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label}>
            <p className="text-display font-medium tracking-tight text-bone">{s.value}</p>
            <p className="mt-2 font-mono text-[11px] tracking-[0.2em] text-bone/60 uppercase">
              {s.label}
            </p>
          </div>
        ))}
      </div>
    </Section>
  );
}

/* ─────────────────────────────────  CTA  ───────────────────────────────── */
function FinalCTA() {
  return (
    <Section>
      <div className="relative overflow-hidden rounded-3xl border border-ink/10 bg-bone p-10 md:p-16">
        <div className="absolute inset-0 gradient-mesh opacity-60" aria-hidden="true" />
        <div className="relative max-w-2xl">
          <Eyebrow>Diagnostic personnalisé</Eyebrow>
          <h2 className="mt-6 text-hero text-ink">
            Décrivez votre panne, recevez une estimation sous 24h ouvrées.
          </h2>
          <p className="mt-5 text-[16px] leading-relaxed text-ink-500">
            Deux étapes : votre panne, puis vos coordonnées. Notre équipe à Lorient vous répond avec
            un prix, sans engagement.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/diagnostic">
              <Button size="lg">
                Demander mon prix
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/contact">
              <Button size="lg" variant="secondary">
                Contacter l'équipe
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </Section>
  );
}
