import { AdminHeader } from '@/components/admin/AdminHeader';
import { RequestForm } from '@/components/admin/crm/RequestForm';
import { readZones } from '@/lib/tarifs';

export const metadata = { title: 'Ajouter un client — Admin TOUBA TECH' };

export default async function NewRequestPage() {
  return (
    <>
      <AdminHeader />
      <div className="mx-auto max-w-4xl px-5 py-8 md:px-8 md:py-10">
        <h1 className="text-2xl font-medium tracking-tight text-ink">Ajouter un client</h1>
        <p className="mt-1 text-sm text-ink-500">
          Pour les appels et les passages à l&apos;atelier. Aucun email n&apos;est envoyé.
        </p>
        <div className="mt-6">
          <RequestForm zones={await readZones()} />
        </div>
      </div>
    </>
  );
}
