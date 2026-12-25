import { createClient } from '@supabase/supabase-js';

/**
 * Server-side Supabase client using the SERVICE_ROLE key.
 * NEVER import this in a Client Component or expose the key in any way
 * that reaches the browser bundle.
 *
 * The service-role key bypasses Row Level Security, which is exactly
 * what we want for trusted server-side inserts (form submissions).
 */
function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable: ${name}. ` +
        `Add it to .env.local (or your hosting environment).`
    );
  }
  return value;
}

/** `cached` : lecture faite dans unstable_cache, qui garde le résultat lui-même et refuse « no-store ». */
export function getServerSupabase(cached = false) {
  return createClient(
    getEnv('NEXT_PUBLIC_SUPABASE_URL'),
    getEnv('SUPABASE_SERVICE_ROLE_KEY'),
    {
      auth: { persistSession: false, autoRefreshToken: false },
      // Sans no-store, Next garde les lectures un an : factures invisibles, produits retirés toujours en ligne.
      global: cached ? {} : { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
    }
  );
}

const PAGE = 1000;

/** Supabase renvoie au plus 1000 lignes par lecture : sans cette boucle, les totaux seraient faux sans prévenir. */
export async function readAll<T>(read: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await read(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    rows.push(...((data ?? []) as T[]));
    if ((data ?? []).length < PAGE) return rows;
  }
}
