import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { getServerSupabase } from '@/lib/supabase';
import { PRICES_TAG, pricesSchema } from '@/lib/tarifs';

export const runtime = 'nodejs';

type Context = { params: { id: string } };

/** Réponse à renvoyer si la demande n'est pas permise, sinon null. */
async function refuse(request: NextRequest, id: string) {
  if (!(await requireAdmin(request))) {
    return NextResponse.json({ error: { code: 'unauthorized', message: 'Session expirée : reconnectez-vous.' } }, { status: 401 });
  }
  return /^[0-9a-f-]{36}$/i.test(id) ? null : NextResponse.json({ error: { code: 'invalid_id' } }, { status: 400 });
}

/** Met le site à jour, ou dit que rien n'a été enregistré (erreur, ou ligne supprimée entre-temps). */
function answer(action: string, { data, error }: { data: unknown[] | null; error: unknown }) {
  if (error || !data?.length) {
    console.error(`[admin/tarifs ${action}] error:`, error ?? 'ligne introuvable');
    return NextResponse.json({ error: { code: 'save_failed', message: "Rien n'a été enregistré. Rechargez la page, puis réessayez." } }, { status: 500 });
  }
  revalidateTag(PRICES_TAG);
  return NextResponse.json({ ok: true });
}

// ── PATCH : remplacer les prix d'un modèle ──
export async function PATCH(request: NextRequest, { params }: Context) {
  const refused = await refuse(request, params.id);
  if (refused) return refused;
  const parsed = pricesSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'validation_failed', message: parsed.error.issues[0]?.message } }, { status: 400 });
  }
  return answer('PATCH', await getServerSupabase().from('repair_prices').update({ prices: parsed.data }).eq('id', params.id).select('id'));
}

// ── DELETE : retirer un modèle ──
export async function DELETE(request: NextRequest, { params }: Context) {
  const refused = await refuse(request, params.id);
  if (refused) return refused;
  return answer('DELETE', await getServerSupabase().from('repair_prices').delete().eq('id', params.id).select('id'));
}
