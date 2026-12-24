import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getServerSupabase } from '@/lib/supabase';
import { sendCustomerMessage } from '@/lib/email';
import { DEVICE_LABELS, PROBLEM_LABELS, STATUS_ORDER, type DiagnosticStatus } from '@/lib/labels';

export const runtime = 'nodejs';

/**
 * POST /api/admin/diagnostics/[id]/message
 * Body: { subject, body, status? } — envoie un email de suivi au client
 * et, si `status` change, met le dossier à jour. Protégé par le middleware.
 */
const messageSchema = z.object({
  subject: z.string().trim().min(3).max(150),
  body: z.string().trim().min(10).max(5000),
  status: z.enum(STATUS_ORDER as [string, ...string[]]).optional(),
});

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) {
    return NextResponse.json({ error: 'Dossier invalide.' }, { status: 400 });
  }
  const parsed = messageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Objet (3 caractères min.) et message (10 caractères min.) obligatoires.' }, { status: 400 });
  }
  const { subject, body } = parsed.data;

  const supabase = getServerSupabase();
  const { data: d } = await supabase
    .from('diagnostics')
    .select('id, reference, status, device, brand, model, problems, full_name, email')
    .eq('id', params.id)
    .maybeSingle();
  if (!d) return NextResponse.json({ error: 'Dossier introuvable.' }, { status: 404 });
  if (!d.email) return NextResponse.json({ error: "Ce client n'a pas donné d'email." }, { status: 400 });

  const status = (parsed.data.status ?? d.status) as DiagnosticStatus;
  let resendId: string | null;
  try {
    resendId = await sendCustomerMessage(d.email, subject, {
      fullName: d.full_name,
      reference: d.reference,
      device: `${DEVICE_LABELS[d.device] ?? d.device} · ${d.brand} ${d.model}`,
      problems: (d.problems as string[]).map((p) => PROBLEM_LABELS[p] ?? p).join(', '),
      status,
      body,
    });
  } catch (err) {
    console.error('[admin/message] send failed:', err);
    const msg = err instanceof Error ? err.message : 'erreur inconnue';
    return NextResponse.json({ error: `L'email n'est pas parti : ${msg}` }, { status: 502 });
  }

  // L'email est parti : la suite ne doit plus faire échouer la requête.
  const warnings: string[] = [];
  if (status !== d.status) {
    const { error } = await supabase.from('diagnostics').update({ status }).eq('id', d.id);
    if (error) {
      console.error('[admin/message] status update failed:', error);
      warnings.push("Email envoyé, mais le statut du dossier n'a pas pu être mis à jour.");
    }
  }
  const { error: logError } = await supabase
    .from('diagnostic_messages')
    .insert({ diagnostic_id: d.id, subject, body, sent_to: d.email, status, resend_id: resendId });
  if (logError) {
    console.error('[admin/message] history insert failed:', logError);
    warnings.push("Email envoyé, mais pas noté dans l'historique : exécutez supabase/migration-domicile-suivi.sql dans Supabase.");
  }

  return NextResponse.json({ ok: true, sentTo: d.email, warnings });
}
