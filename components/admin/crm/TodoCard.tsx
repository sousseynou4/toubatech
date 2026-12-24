import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { Todo } from '@/lib/crm';

const SHOWN = 8;

export function TodoCard({ todos }: { todos: Todo[] }) {
  return (
    <section aria-labelledby="todo-title" className="rounded-2xl border border-ink/10 bg-bone">
      <h2 id="todo-title" className="px-5 pt-5 text-[15px] font-medium tracking-tight text-ink">
        À faire {todos.length > 0 && <span className="text-ink-500">({todos.length})</span>}
      </h2>
      {todos.length === 0 ? (
        <p className="px-5 pb-5 pt-3 text-sm text-ink-500">Rien en attente.</p>
      ) : (
        <ul className="mt-2 divide-y divide-ink/5 pb-2">
          {todos.slice(0, SHOWN).map((t) => (
            <li key={t.key}>
              <Link href={t.href} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-mist/40">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">{t.action}</span>
                  <span className="block break-words text-xs text-ink-500">{t.detail}</span>
                </span>
                <ChevronRight className="h-4 w-4 flex-shrink-0 text-ink-300" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {todos.length > SHOWN && <p className="px-5 pb-4 text-xs text-ink-500">Et {todos.length - SHOWN} de plus.</p>}
    </section>
  );
}
