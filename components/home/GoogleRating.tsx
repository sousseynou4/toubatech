import { Star } from 'lucide-react';
import { ratingText, readReviews } from '@/lib/avis';
import { formatDateFr } from '@/lib/invoice';
import { GOOGLE_PROFILE } from '@/lib/site';

function Stars({ className }: { className: string }) {
  return (
    <span className={`flex w-max gap-0.5 ${className}`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className="h-[18px] w-[18px]" fill="currentColor" strokeWidth={0} />
      ))}
    </span>
  );
}

/** Note de la fiche Google. La loi demande de dire si les avis montrés sont vérifiés (art. L.121-3 C. conso) : garder la 2e ligne. */
export async function GoogleRating({ className }: { className: string }) {
  const { rating, count, checkedOn } = await readReviews();
  return (
    <div className={className}>
      <a href={GOOGLE_PROFILE} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-6 flex-wrap items-center gap-x-2.5 text-[15px] text-ink">
        <span className="relative" aria-hidden="true">
          <Stars className="text-ink/15" />
          <span className="absolute inset-0 overflow-hidden" style={{ width: `${rating * 20}%` }}>
            <Stars className="text-amber-500" />
          </span>
        </span>
        <span>
          <strong className="font-medium">{ratingText(rating)} sur 5</strong> · <span className="underline underline-offset-4">{count} avis Google</span>
        </span>
      </a>
      <p className="mt-1 text-xs text-ink-500">Note du {formatDateFr(checkedOn)}, avis non vérifiés</p>
    </div>
  );
}
