import type { Metadata, Viewport } from 'next';
import Image from 'next/image';
import { Suspense, type ReactNode } from 'react';
import { AppShell } from '@/components/AppShell';
import { BoardProvider } from '@/components/BoardProvider';
import { ToastProvider } from '@/components/ToastProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Kanban Research Task Board',
  description: 'Single-page Kanban board for thesis and research tasks',
  icons: { icon: { url: '/favicon.svg', type: 'image/svg+xml' } },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#board">Skip to board</a>
        <header className="topbar">
          <Image src="/logo.svg" alt="" width={24} height={24} priority />
          <h1 className="topbar__title">Kanban Research Task Board</h1>
        </header>
        <ToastProvider>
          <BoardProvider>
            <Suspense>
              <AppShell>{children}</AppShell>
            </Suspense>
          </BoardProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
