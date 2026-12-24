import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import { HOME_DELAY } from '@/lib/deplacement';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Réparation de téléphone à Lorient, chez vous ou à l'atelier · TOUBA TECH",
    template: '%s · TOUBA TECH',
  },
  description:
    `TOUBA TECH (Toubatech) répare votre téléphone à Lorient, à l'atelier ou chez vous ${HOME_DELAY} : écran, batterie, charge. Devis gratuit, garantie 12 mois.`,
  keywords: [
    'Toubatech',
    'réparation smartphone Lorient',
    'réparation téléphone à domicile Lorient',
    'réparation écran téléphone Lorient',
    'iPhone reconditionné Morbihan',
    'micro-soudure Lorient',
    'pièces détachées smartphone',
    'tablette reconditionnée',
  ],
  applicationName: 'TOUBA TECH',
  authors: [{ name: 'TOUBA TECH' }],
  creator: 'TOUBA TECH',
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    url: '/',
    siteName: 'TOUBA TECH',
    title: `Votre téléphone réparé chez vous, ${HOME_DELAY}`,
    description: "Écran, batterie, charge : le technicien vient à Lorient et autour. Prix total en ligne, garantie 12 mois.",
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TOUBA TECH',
    description: `Votre téléphone réparé chez vous, ${HOME_DELAY}, à Lorient et autour.`,
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-bone font-sans text-ink-700 antialiased">
        {children}
      </body>
    </html>
  );
}
