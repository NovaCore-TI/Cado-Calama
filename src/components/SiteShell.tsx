'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Navbar } from './Navbar';
import { Breadcrumbs } from './Breadcrumbs';
import { FloatingCareDock } from './FloatingCareDock';
import { DentalBackdropCanvas } from './DentalBackdropCanvas';
import { publicPageLabels } from '@/lib/public-pages';

export function SiteShell({ children, footer, siteUrl }: { children: ReactNode; footer: ReactNode; siteUrl: string }) {
  const path = usePathname();
  const isIntranet = path.startsWith('/admin');

  if (isIntranet) return <main id="main-content" tabIndex={-1} className="min-h-screen">{children}</main>;

  const label = Object.hasOwn(publicPageLabels, path) ? publicPageLabels[path] : undefined;
  const current = label && path !== '/' ? { href: path, label } : null;
  const parents = path.startsWith('/equipo/') ? [{ href: '/equipo', label: publicPageLabels['/equipo'] }] : [];

  return <>
    <DentalBackdropCanvas />
    <Navbar />
    <main id="main-content" tabIndex={-1} className="relative z-10 flex-1 bg-transparent">
      {current && (
        <div className="border-b border-[#E2E7E7]/80 bg-[#F6F8F8]/90 backdrop-blur-sm">
          <Breadcrumbs items={[...parents, current]} siteUrl={siteUrl} className="mx-auto max-w-7xl px-6 py-3 sm:px-8" />
        </div>
      )}
      {children}
    </main>
    {footer}
    <FloatingCareDock />
  </>;
}
