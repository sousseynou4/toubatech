import { AdminHeader } from '../AdminHeader';

/** Lecture impossible : le dire, plutôt qu'afficher une liste vide ou des zéros. */
export function ReadError({ title, sql = 'migration-domicile-suivi.sql' }: { title: string; sql?: string }) {
  return (
    <>
      <AdminHeader />
      <div className="mx-auto max-w-6xl px-5 py-10 md:px-8">
        <h1 className="text-2xl font-medium tracking-tight text-ink">{title}</h1>
        <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Impossible de lire vos données. Rechargez la page. Si le message reste, exécutez
          supabase/{sql} dans Supabase › SQL Editor.
        </p>
      </div>
    </>
  );
}
