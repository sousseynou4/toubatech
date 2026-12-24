import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { PART_LABELS } from '@/lib/crm';
import { todayParis } from '@/lib/invoice';
import { getServerSupabase } from '@/lib/supabase';

export const runtime = 'nodejs';

const partSchema = z.object({
  id: z.string().uuid().optional(),
  supplier: z.string().trim().min(1, 'Indiquez le fournisseur').max(80),
  brand: z.string().trim().min(1, 'Indiquez la marque').max(40),
  model: z.string().trim().min(1, 'Indiquez le modèle').max(80),
  problem: z.string().refine((p) => p in PART_LABELS, 'Pièce inconnue'),
  quality: z.string().trim().max(80),
  price_cents: z.number().int().positive('Indiquez un prix, par exemple 46,44').max(1_000_000),
});

// ── POST : enregistrer un prix de pièce. Même pièce chez le même fournisseur : le prix est remplacé. ──
export async function POST(request: NextRequest) {
  if (!(await requireAdmin(request))) {
    return NextResponse.json({ error: { code: 'unauthorized', message: 'Session expirée : reconnectez-vous.' } }, { status: 401 });
  }

  const parsed = partSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'validation_failed', message: parsed.error.issues[0]?.message } }, { status: 400 });
  }

  const { id, ...part } = parsed.data;
  const row = { ...part, checked_on: todayParis() };
  const table = getServerSupabase().from('part_prices');
  const { error } = await (id
    ? table.update(row).eq('id', id)
    : table.upsert(row, { onConflict: 'supplier,brand,model,problem,quality' }));
  if (error) {
    console.error('[admin/part-prices POST] error:', error);
    const message = error.code === '23505' ? 'Cette pièce est déjà dans la liste chez ce fournisseur.' : "Le prix n'a pas été enregistré. Réessayez.";
    return NextResponse.json({ error: { code: 'save_failed', message } }, { status: error.code === '23505' ? 409 : 500 });
  }
  return NextResponse.json({ ok: true });
}
