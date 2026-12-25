import { NextResponse, type NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { getServerSupabase } from '@/lib/supabase';
import { readZones } from '@/lib/tarifs';
import { manualRequestSchema, requestRow } from '@/lib/validation';

export const runtime = 'nodejs';

// ── POST : ajouter une demande reçue par téléphone ou à l'atelier. Aucun email ne part. ──
export async function POST(request: NextRequest) {
  if (!(await requireAdmin(request))) {
    return NextResponse.json({ error: 'Session expirée : reconnectez-vous.' }, { status: 401 });
  }

  const parsed = manualRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    const names: Record<string, string> = { fullName: 'le nom', phone: 'le téléphone', email: "l'email", model: 'le modèle', problems: 'la panne', source: "l'origine" };
    return NextResponse.json({ error: `Vérifiez ${names[String(field)] ?? 'les champs'}.` }, { status: 400 });
  }

  const row = requestRow(parsed.data, await readZones());
  const { error } = await getServerSupabase()
    .from('diagnostics')
    .insert({ ...row, status: parsed.data.status, price_cents: parsed.data.priceCents, consent_given: false });
  if (error) {
    console.error('[admin/diagnostics POST] insert failed:', error);
    return NextResponse.json({ error: "Le client n'a pas été enregistré. Réessayez." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, reference: row.reference }, { status: 201 });
}
