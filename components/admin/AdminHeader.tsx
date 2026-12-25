import Link from 'next/link';
import { LogoutButton } from './LogoutButton';

const NAV = [
  { href: '/admin', label: 'Tableau de bord' },
  { href: '/admin/clients', label: 'Clients' },
  { href: '/admin/factures', label: 'Factures' },
  { href: '/admin/comptes', label: 'Comptes' },
  { href: '/admin/previsions', label: 'Prévisions' },
  { href: '/admin/tarifs', label: 'Tarifs' },
  { href: '/admin/prix-pieces', label: 'Prix des pièces' },
];

export function AdminHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink/8 bg-bone/90 backdrop-blur-xl">
      <div className="mx-auto flex h-12 max-w-7xl items-center justify-between px-5 md:h-16 md:px-8">
        <div className="flex items-center gap-4">
          <Link href="/admin" className="flex items-center gap-2.5">
            <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
              <rect x="2" y="2" width="24" height="24" rx="7" fill="#003366" />
              <path
                d="M9 14.5L12.5 18L19.5 11"
                stroke="#339966"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
            <span className="hidden text-[15px] font-medium tracking-tight text-ink sm:inline">
              TOUBA <span className="text-emerald">TECH</span>
            </span>
          </Link>
          <span className="hidden h-4 w-px bg-ink/15 sm:inline-block" />
          <span className="hidden font-mono text-[10px] tracking-[0.2em] text-ink-400 uppercase sm:inline">
            Console admin
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            target="_blank"
            rel="noopener"
            className="text-xs text-ink-500 transition-colors hover:text-ink"
          >
            Voir le site ↗
          </Link>
          <LogoutButton />
        </div>
      </div>
      {/* Sur téléphone, le menu passe à la ligne : en défilant, il cachait « Tarifs ». */}
      <nav className="mx-auto flex max-w-7xl flex-wrap px-2 pb-2 md:gap-1 md:px-6" aria-label="Console admin">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="whitespace-nowrap rounded-full px-2.5 py-2 text-sm text-ink-600 transition-colors hover:bg-ink/5 hover:text-ink md:px-3"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
