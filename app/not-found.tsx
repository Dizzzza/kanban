'use client';
// Any unknown URL: show a "Not found" dialog over the board.
import { usePathname } from 'next/navigation';
import { NotFoundDialog } from '@/components/Modal';

export default function NotFound() {
  return <NotFoundDialog message={`No page at “${usePathname()}”.`} />;
}
