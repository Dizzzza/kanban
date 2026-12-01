'use client';
// Board page shell: toolbar + board stay mounted; route pages render dialogs on top.
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { parseFilters } from '@/lib/filters';
import { useBoardState } from './BoardProvider';
import { Board } from './Board';
import { Toolbar } from './Toolbar';

export function AppShell({ children }: { children: ReactNode }) {
  const state = useBoardState();
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const filters = parseFilters(params);
  const modalOpen = pathname !== '/';

  // Old hash links (#/task/:id?…) from the vanilla version keep working.
  useEffect(() => {
    if (window.location.hash.startsWith('#/')) router.replace(window.location.hash.slice(1));
  }, [router]);

  return (
    <>
      <main className="page" inert={modalOpen}>
        <Toolbar state={state} filters={filters} />
        {state
          ? <Board state={state} filters={filters} modalOpen={modalOpen} />
          : <div id="board" className="board" aria-busy="true" aria-label="Loading board" />}
      </main>
      {state && children}
    </>
  );
}
