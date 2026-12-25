import { NextResponse, type NextRequest } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getServerSupabase } from '@/lib/supabase';
import { analyzeDiagnostic, type DiagnosticForAi, type PartForAi } from '@/lib/ai-diagnostic';
import { partsFor, type PartPrice } from '@/lib/crm';
import { readPrices } from '@/lib/tarifs';

export const runtime = 'nodejs';
// shortcut: 60 s = plafond du plan Vercel Hobby sans Fluid ; l'analyse prend ~15-40 s. Passer en tâche de fond si ça déborde.
export const maxDuration = 60;

/**
 * POST /api/admin/diagnostics/[id]/ai — lance l'agent IA sur la demande et
 * enregistre son rapport (prix proposé + marche à suivre). Protégé par le middleware.
 */
export async function POST(_request: NextRequest, { params }: { params: { id: string } }) {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) {
    return NextResponse.json({ error: 'Dossier invalide.' }, { status: 400 });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "Agent IA pas encore branché : ajoutez la variable ANTHROPIC_API_KEY dans Vercel (Settings › Environment Variables), puis redéployez." },
      { status: 503 }
    );
  }

  const supabase = getServerSupabase();
  const { data: d } = await supabase
    .from('diagnostics')
    .select('reference, device, brand, model, color, problems, problem_details, incident, incident_details, pickup, city, travel_cents, technician_notes')
    .eq('id', params.id)
    .maybeSingle();
  if (!d) return NextResponse.json({ error: 'Dossier introuvable.' }, { status: 404 });

  // Catalogue de pièces : facultatif, l'analyse se fait sans s'il est vide ou absent.
  const { data: parts } = await supabase
    .from('spare_parts')
    .select('name, quality_grade, retail_price_cents, stock_status')
    .eq('active', true)
    .ilike('device_model', `%${d.model}%`)
    .limit(20);

  const { data: costs } = await supabase
    .from('part_prices')
    .select('id, supplier, brand, model, problem, quality, price_cents, checked_on')
    .eq('brand', d.brand);

  let report;
  try {
    const known = partsFor((costs ?? []) as PartPrice[], d.brand, d.model, d.problems);
    report = await analyzeDiagnostic(d as DiagnosticForAi, (parts ?? []) as PartForAi[], known, await readPrices());
  } catch (err) {
    console.error('[admin/ai] analysis failed:', err);
    let msg = err instanceof Error ? err.message : 'erreur inconnue';
    if (err instanceof Anthropic.AuthenticationError) msg = 'clé ANTHROPIC_API_KEY refusée par Anthropic.';
    else if (err instanceof Anthropic.RateLimitError) msg = 'trop de demandes en même temps, réessayez dans une minute.';
    else if (err instanceof Anthropic.APIError) msg = `service IA indisponible (${err.status ?? 'réseau'}), réessayez.`;
    return NextResponse.json({ error: `Analyse impossible : ${msg}` }, { status: 502 });
  }

  const { error } = await supabase
    .from('diagnostics')
    .update({
      ai_report: report,
      ai_processed_at: new Date().toISOString(),
      estimated_cost_min: report.total_min_eur * 100,
      estimated_cost_max: report.total_max_eur * 100,
    })
    .eq('id', params.id);
  if (error) {
    console.error('[admin/ai] save failed:', error);
    return NextResponse.json({ error: "Analyse faite, mais pas enregistrée. Réessayez." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
