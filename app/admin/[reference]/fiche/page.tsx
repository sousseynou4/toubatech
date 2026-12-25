import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { PrintButton } from '@/components/admin/PrintButton';
import { RepairSheet, sheetTotal, type SheetRequest } from '@/components/admin/RepairSheet';
import { getServerSupabase } from '@/lib/supabase';

// Devient le nom du PDF enregistré.
export const generateMetadata = ({ params }: { params: { reference: string } }) => ({
  title: `Fiche ${params.reference} — TOUBA TECH`,
});

export default async function RepairSheetPage({ params }: { params: { reference: string } }) {
  const { data: request } = await getServerSupabase()
    .from('diagnostics')
    .select('reference, device, brand, model, color, problems, full_name, email, phone, pickup, city, price_cents, travel_cents')
    .eq('reference', params.reference)
    .maybeSingle<SheetRequest>();
  if (!request) notFound();

  return (
    <>
      <div className="print:hidden">
        <AdminHeader />
      </div>
      <style>{'@page { size: A4; margin: 12mm; }'}</style>
      <div className="mx-auto max-w-5xl px-3 py-8 md:px-8 print:p-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 px-2 print:hidden">
          <Link href={`/admin/${request.reference}`} className="inline-flex items-center gap-1.5 text-xs text-ink-500 transition-colors hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Retour à la demande
          </Link>
          <PrintButton />
          <p className="w-full max-w-2xl text-sm text-ink-500">
            Remplissez la fiche avec le client et faites-le signer au doigt. Touchez ensuite « Imprimer / PDF », gardez le PDF et
            envoyez-le au client : rien n&apos;est enregistré sur cette page. Vous pouvez aussi l&apos;imprimer et la remplir au stylo.
          </p>
          <Link href={`/admin/${request.reference}#prix`} className="py-2 text-sm text-ink underline underline-offset-4">
            Modifier le prix
          </Link>
          {sheetTotal(request).total === null && (
            <p role="alert" className="w-full rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Il manque un montant. Touchez « Modifier le prix », enregistrez le prix et les frais, puis revenez ici.
            </p>
          )}
        </div>
        <RepairSheet request={request} />
      </div>
    </>
  );
}
