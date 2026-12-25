import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { modelKey, RANGES } from '@/app/(public)/reparation/data';
import { BRAND_CATALOG } from '@/components/diagnostic/types';
import { requireAdmin } from '@/lib/auth';
import { getServerSupabase } from '@/lib/supabase';
import { PRICES_TAG, pricesSchema, readPriceRows } from '@/lib/tarifs';

export const runtime = 'nodejs';

const BRANDS = BRAND_CATALOG.smartphone.filter((b) => b !== 'Autre');

const newModelSchema = z
  .object({
    brand: z.string().refine((b) => BRANDS.includes(b), 'Choisissez la marque'),
    model: z
      .string()
      .trim()
      .max(60)
      .refine((m) => modelKey(m) !== '', 'Indiquez le modèle, par exemple iPhone 16 Pro')
      // L'accueil et la réservation à domicile ne parlent que de téléphones.
      .refine((m) => !/ipad|macbook|watch|\btab\b/i.test(m), 'Cette liste est réservée aux téléphones'),
    prices: pricesSchema,
  })
  // « Galaxy S23 » rangé chez Apple serait montré aux clients comme « iPhone S23 ».
  .refine(
    ({ brand, model }) => !BRANDS.some((b) => b !== brand && new RegExp(`\\b(${b}|${RANGES[b] ?? b})`, 'i').test(model)),
    'La marque et le modèle ne vont pas ensemble : vérifiez la marque'
  )
  // Ce nom est montré aux clients : « 16 Pro » ou « Iphone 16 Pro » → « iPhone 16 Pro », « 13 » de Xiaomi → « Xiaomi 13 ».
  .transform(({ brand, model, prices }) => {
    const name = model.replace(/^((apple|samsung|iphone|galaxy) *)+/i, '');
    return { brand, prices, model: RANGES[brand] ? `${RANGES[brand]} ${name}` : /^\d/.test(name) ? `${brand} ${name}` : name };
  });

// ── POST : ajouter un modèle avec ses prix ──
export async function POST(request: NextRequest) {
  if (!(await requireAdmin(request))) {
    return NextResponse.json({ error: { code: 'unauthorized', message: 'Session expirée : reconnectez-vous.' } }, { status: 401 });
  }

  const parsed = newModelSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'validation_failed', message: parsed.error.issues[0]?.message } }, { status: 400 });
  }

  const row = parsed.data;
  try {
    const twin = (await readPriceRows()).find((r) => r.brand === row.brand && modelKey(r.model) === modelKey(row.model));
    if (twin) {
      return NextResponse.json({ error: { code: 'duplicate', message: `${twin.model} est déjà dans la liste : touchez sa ligne pour changer ses prix.` } }, { status: 409 });
    }
    const { error } = await getServerSupabase().from('repair_prices').insert(row);
    if (error) throw error;
  } catch (error) {
    console.error('[admin/tarifs POST] error:', error);
    return NextResponse.json({ error: { code: 'save_failed', message: "Le modèle n'a pas été ajouté. Réessayez." } }, { status: 500 });
  }
  revalidateTag(PRICES_TAG);
  return NextResponse.json({ ok: true, model: row.model });
}
