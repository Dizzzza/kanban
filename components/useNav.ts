'use client';
// Navigation helpers: every route change keeps the active filters in the query string.
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { filterQueryString } from '@/lib/filters';

export function useNav() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  return useMemo(() => {
    const qs = (overrides?: Record<string, string | undefined>) => filterQueryString(params, overrides);
    const push = (url: string) => router.push(url, { scroll: false });
    return {
      board: () => push(`/${qs()}`),
      task: (id: string) => push(`/task/${encodeURIComponent(id)}${qs()}`),
      edit: (id: string) => push(`/task/${encodeURIComponent(id)}/edit${qs()}`),
      create: (status?: string) => push(`/new${qs({ status })}`),
      taskHref: (id: string) => `/task/${encodeURIComponent(id)}${qs()}`,
      /** replace=true updates the URL without adding a history entry (used while typing). */
      setFilter: (name: string, value: string, { replace = false } = {}) => {
        const url = `${pathname}${qs({ [name]: value })}`;
        if (replace) router.replace(url, { scroll: false }); else push(url);
      },
      clearFilters: () => push(pathname),
    };
  }, [router, pathname, params]);
}
