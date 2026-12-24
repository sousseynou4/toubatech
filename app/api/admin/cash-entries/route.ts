import { NextResponse, type NextRequest } from 'next/server';
import { getServerSupabase } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { cashEntrySchema } from '@/lib/comptes';

export const runtime = 'nodejs';

// ── POST : enregistrer une dépense ou une somme encaissée sans facture ──
export async function POST(request: NextRequest) {
  if (!(await requireAdmin(request))) {
    return NextResponse.json({ error: { code: 'unauthorized', message: 'Session expirée : reconnectez-vous.' } }, { status: 401 });
  }

  const parsed = cashEntrySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'validation_failed', message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const { error } = await getServerSupabase().from('cash_entries').insert(parsed.data);
  if (error) {
    console.error('[admin/cash-entries POST] error:', error);
    return NextResponse.json({ error: { code: 'insert_failed', message: "La ligne n'a pas été enregistrée. Réessayez." } }, { status: 500 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
