import { NextResponse, type NextRequest } from 'next/server';
import { getServerSupabase } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export const runtime = 'nodejs';

// ── DELETE : retirer une saisie manuelle (les règlements de factures n'en font pas partie) ──
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  if (!(await requireAdmin(request))) {
    return NextResponse.json({ error: { code: 'unauthorized', message: 'Session expirée : reconnectez-vous.' } }, { status: 401 });
  }
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) {
    return NextResponse.json({ error: { code: 'invalid_id' } }, { status: 400 });
  }

  const { error } = await getServerSupabase().from('cash_entries').delete().eq('id', params.id);
  if (error) {
    console.error('[admin/cash-entries DELETE] error:', error);
    return NextResponse.json({ error: { code: 'delete_failed', message: "La ligne n'a pas été supprimée. Réessayez." } }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
