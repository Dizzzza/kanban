'use client';
import { usePathname } from 'next/navigation';
import { NotFoundDialog } from '@/components/Modal';

export default function NotFound() {
  return <NotFoundDialog message={`No page at “${usePathname()}”.`} />;
}
