import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { getServerSupabase } from '@/lib/supabase';
import { PRICES_TAG, ZONES_KEY, zonesSchema } from '@/lib/tarifs';

export const runtime = 'nodejs';

// ── PUT : remplacer les frais de déplacement, d'un seul coup ──
export async function PUT(request: NextRequest) {
  if (!(await requireAdmin(request))) {
    return NextResponse.json({ error: { code: 'unauthorized', message: 'Session expirée : reconnectez-vous.' } }, { status: 401 });
  }
  const parsed = zonesSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'validation_failed', message: parsed.error.issues[0]?.message } }, { status: 400 });
  }
  const { error } = await getServerSupabase().from('site_settings').upsert({ key: ZONES_KEY, value: parsed.data });
  if (error) {
    console.error('[admin/tarifs/deplacement PUT] error:', error);
    return NextResponse.json({ error: { code: 'save_failed', message: "Rien n'a été enregistré. Rechargez la page, puis réessayez." } }, { status: 500 });
  }
  revalidateTag(PRICES_TAG);
  return NextResponse.json({ ok: true });
}
