import { z } from 'zod';
import { todayParis } from './invoice';
import { siteSetting } from './tarifs';

/** Ligne de la table site_settings qui garde la note de la fiche Google. */
export const REVIEWS_KEY = 'avis-google';

export interface GoogleReviews {
  rating: number;
  count: number;
  /** Jour où la note a été lue sur Google, montré avec elle. */
  checkedOn: string;
}

/** Lue sur la fiche Google. La suite se règle dans l'admin, sur le tableau de bord. */
const DEFAULT_REVIEWS: GoogleReviews = { rating: 4.9, count: 7, checkedOn: '2026-12-26' };

/** Tapés comme sur Google : « 4,9 » et « 7 ». Ils valent pour aujourd'hui. */
export const reviewsSchema = z
  .object({
    rating: z.string().trim().regex(/^([1-4]([.,]\d)?|5([.,]0)?)$/, 'Tapez la note comme sur Google, par exemple 4,9.'),
    count: z.string().trim().regex(/^[1-9]\d{0,4}$/, "Tapez le nombre d'avis, par exemple 7."),
  })
  .transform(({ rating, count }): GoogleReviews => ({ rating: Number(rating.replace(',', '.')), count: Number(count), checkedOn: todayParis() }));

/** 4.9 → « 4,9 », 5 → « 5,0 », comme sur Google. */
export const ratingText = (rating: number) => rating.toFixed(1).replace('.', ',');

/**
 * Note montrée aux clients.
 * shortcut: recopiée à la main depuis Google ; passer à l'API Places (clé et carte bancaire) si les avis arrivent chaque semaine.
 */
export const readReviews = () => siteSetting(REVIEWS_KEY, DEFAULT_REVIEWS);
