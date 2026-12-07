import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { serializeStructuredData } from '@/lib/site';

type Crumb = { href: string; label: string };

export function Breadcrumbs({ items, siteUrl, className }: {
  items: Crumb[];
  siteUrl: string;
  className?: string;
}) {
  const trail = [{ href: '/', label: 'Inicio' }, ...items];
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(({ href, label }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: label,
      item: siteUrl + href,
    })),
  };
  return (
    <nav aria-label="Ruta de navegación" className={className}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(schema) }} />
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-[#5C4E57]">
        {trail.map(({ href, label }, index) => (
          <li key={href} className="flex min-w-0 items-center gap-1.5">
            {index > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#B3BFBF]" aria-hidden="true" />}
            {index === trail.length - 1
              ? <span aria-current="page" className="font-semibold text-[#513D49]">{label}</span>
              : <Link href={href} className="font-medium text-[#8A3D7D] underline-offset-4 hover:underline">{label}</Link>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
