import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowUpRight,
  Leaf,
  Scale,
  Users,
  MapPin,
  Cpu,
} from 'lucide-react';
import { Section, Eyebrow } from '@/components/ui/Section';

export const metadata: Metadata = {
  title: 'Engagement écologique — Loi AGEC, réparation à Lorient',
  description:
    "TOUBA TECH s'engage pour une tech durable en Bretagne : conformité à la Loi AGEC, économie circulaire. Réparation et reconditionné à Lorient, Morbihan et toute la Bretagne.",
  alternates: { canonical: '/ecologie' },
  openGraph: {
    title: 'Engagement écologique — TOUBA TECH',
    description:
      "Loi AGEC, économie circulaire bretonne. Notre engagement pour le numérique responsable.",
    url: '/ecologie',
  },
};

export default function EcologiePage() {
  return (
    <>
      <Hero />
      <LoiAGEC />
      <CircularEconomy />
      <BretagneLocal />
      <FinalCTA />
    </>
  );
}

/* ─────────────────────────────────  HERO  ───────────────────────────────── */
function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-ink/8">
      <div className="absolute inset-0 gradient-mesh opacity-70" aria-hidden="true" />
      <div className="absolute inset-0 grid-bg opacity-30" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl px-5 py-22 md:px-8 md:py-30">
        <nav
          aria-label="Fil d'Ariane"
          className="mb-8 font-mono text-[11px] tracking-[0.18em] text-ink-400 uppercase"
        >
          <Link href="/" className="transition-colors hover:text-ink">
            Accueil
          </Link>
          <span className="mx-2 text-ink-300">/</span>
          <span className="text-ink">Engagement écologique</span>
        </nav>

        <div className="max-w-3xl">
          <Eyebrow>Tech durable · Bretagne · Économie circulaire</Eyebrow>
          <h1 className="mt-6 text-display text-ink">
            Une tech qui dure,
            <br />
            <span className="text-emerald">une planète qui respire.</span>
          </h1>
          <p className="mt-8 max-w-2xl text-[18px] leading-relaxed text-ink-500">
            La fabrication d'un smartphone neuf émet en moyenne <strong className="text-ink">80 kg
            de CO₂</strong> et mobilise plus de 70 matériaux, souvent issus de mines dégradant
            les écosystèmes. Chez TOUBA TECH, à Lorient, nous croyons qu'un appareil bien réparé
            ou bien reconditionné vaut tous les neufs du monde.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────  LOI AGEC  ───────────────────────────────── */
function LoiAGEC() {
  return (
    <Section className="border-t border-ink/8">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Eyebrow>Loi AGEC · 2020</Eyebrow>
          <h2 className="mt-6 text-hero text-ink">
            La loi qui change
            <br />
            <span className="text-emerald">la donne.</span>
          </h2>
          <p className="mt-6 text-[16px] leading-relaxed text-ink-500">
            La Loi Anti-Gaspillage pour une Économie Circulaire (AGEC), promulguée le 10 février
            2020, encadre la lutte contre l'obsolescence programmée et favorise le réemploi.
            Elle impose la transparence sur la réparabilité des produits et soutient
            l'écosystème de la réparation et du reconditionné.
          </p>
        </div>

        <div className="space-y-3 lg:col-span-7">
          <AGECMeasure
            icon={Scale}
            title="Indice de réparabilité affiché"
            description="Tous les smartphones, ordinateurs portables, télévisions et machines à laver vendus en France affichent une note sur 10. Plus l'indice est élevé, plus l'appareil est conçu pour durer. Nous privilégions les appareils avec un indice ≥ 7."
          />
          <AGECMeasure
            icon={Cpu}
            title="Disponibilité des pièces détachées"
            description="Les fabricants doivent désormais garantir la disponibilité des pièces détachées et leur livraison rapide aux réparateurs. C'est ce qui rend notre activité possible et pérenne."
          />
        </div>
      </div>
    </Section>
  );
}

function AGECMeasure({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Scale;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-bone p-6 md:p-7">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-emerald/10 text-emerald">
          <Icon className="h-5 w-5" strokeWidth={1.6} />
        </span>
        <div>
          <h3 className="text-[17px] font-medium tracking-tight text-ink">{title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">{description}</p>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────  CIRCULAR ECONOMY  ───────────────────────────────── */
function CircularEconomy() {
  return (
    <Section className="border-t border-ink/8">
      <div className="max-w-3xl">
        <Eyebrow>Économie circulaire</Eyebrow>
        <h2 className="mt-6 text-hero text-ink">
          Réparer, réemployer,
          <br />
          <span className="text-emerald">refuser le gaspillage.</span>
        </h2>
        <p className="mt-6 text-[16px] leading-relaxed text-ink-500">
          Le modèle linéaire "extraire → fabriquer → utiliser → jeter" est intenable. L'économie
          circulaire boucle le cycle : ce qui peut être réparé est réparé, ce qui ne l'est plus
          est démonté pour récupérer ses composants. À chaque étape, on évite l'extraction
          minière, on réduit les émissions et on prolonge la valeur des matériaux.
        </p>
      </div>

      <div className="mt-14 grid gap-px overflow-hidden rounded-3xl bg-ink/8 md:grid-cols-3">
        <CircularStep
          number="01"
          title="Réparation prioritaire"
          description="Avant toute autre option, nous évaluons la réparabilité. Un écran cassé n'est pas une fin de vie — c'est une intervention de 90 minutes."
        />
        <CircularStep
          number="02"
          title="Reconditionnement local"
          description="Les appareils non récupérables par leur propriétaire sont reconditionnés dans notre atelier à Lorient, testés, garantis 12 mois, et revendus."
        />
        <CircularStep
          number="03"
          title="Recyclage responsable"
          description="En dernier recours, les composants sont confiés à un éco-organisme partenaire pour récupération matière (cuivre, terres rares, plastiques)."
        />
      </div>
    </Section>
  );
}

function CircularStep({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-bone p-7 md:p-8">
      <p className="font-mono text-xs tracking-[0.2em] text-emerald">{number}</p>
      <h3 className="mt-6 text-h2 text-ink">{title}</h3>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-500">{description}</p>
    </div>
  );
}

/* ─────────────────────────────────  BRETAGNE LOCAL  ───────────────────────────────── */
function BretagneLocal() {
  return (
    <Section className="border-t border-ink/8 bg-mist/30">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Eyebrow>Ancré en Bretagne</Eyebrow>
          <h2 className="mt-6 text-hero text-ink">
            Une réparation
            <br />
            <span className="text-emerald">de proximité.</span>
          </h2>
          <p className="mt-6 text-[16px] leading-relaxed text-ink-500">
            Notre activité de recyclage électronique, de réparation de smartphones et de
            reconditionnement est ancrée à Lorient et rayonne sur l'ensemble du Morbihan,
            de l'Ille-et-Vilaine, du Finistère et des Côtes-d'Armor. Choisir un acteur breton,
            c'est garder la valeur ajoutée localement, créer des emplois en région et réduire
            l'empreinte logistique de chaque intervention.
          </p>
        </div>

        <div className="space-y-3 lg:col-span-7">
          <LocalCard
            icon={MapPin}
            title="Atelier à Lorient"
            description="Notre site principal accueille les dépôts directs, les diagnostics complexes et le reconditionnement. Tous nos techniciens y travaillent."
          />
          <LocalCard
            icon={Users}
            title="Réseau de proximité"
            description="Nous nous appuyons sur un réseau de partenaires locaux en Bretagne pour la collecte de matériel, l'accompagnement social et la sensibilisation au numérique responsable."
          />
          <LocalCard
            icon={Leaf}
            title="Circuit court électronique"
            description="Les pièces détachées proviennent de fournisseurs européens autant que possible. Les appareils reconditionnés sont sourcés en France et reconditionnés localement."
          />
        </div>
      </div>
    </Section>
  );
}

function LocalCard({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof MapPin;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-bone p-6 md:p-7">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-emerald/10 text-emerald">
          <Icon className="h-5 w-5" strokeWidth={1.6} />
        </span>
        <div>
          <h3 className="text-[17px] font-medium tracking-tight text-ink">{title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">{description}</p>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────  CTA  ───────────────────────────────── */
function FinalCTA() {
  return (
    <Section>
      <div className="relative overflow-hidden rounded-3xl border border-ink/10 bg-bone p-10 md:p-16">
        <div className="absolute inset-0 gradient-mesh opacity-60" aria-hidden="true" />
        <div className="relative max-w-2xl">
          <Eyebrow>Passez à l'action</Eyebrow>
          <h2 className="mt-6 text-hero text-ink">
            Votre appareil mérite
            <br />
            <span className="text-emerald">une seconde vie.</span>
          </h2>
          <p className="mt-5 text-[16px] leading-relaxed text-ink-500">
            Que vous ayez un appareil à faire réparer ou que vous cherchiez à acheter
            reconditionné, vous participez concrètement à l'économie circulaire bretonne.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/diagnostic"
              className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-ink px-7 text-[15px] font-medium text-bone shadow-soft transition-all hover:bg-ink-700 hover:shadow-lift"
            >
              Diagnostic gratuit
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/boutique"
              className="inline-flex h-13 items-center justify-center gap-2 rounded-full border border-ink/15 bg-bone px-7 text-[15px] font-medium text-ink transition-all hover:border-ink/30 hover:bg-mist/40"
            >
              Voir la boutique reconditionné
            </Link>
          </div>
        </div>
      </div>
    </Section>
  );
}
