'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, Quote } from 'lucide-react';
import { CLINIC } from '@/lib/clinic';
import { TESTIMONIAL_IMAGE_WIDTHS, type Testimonial } from '@/lib/testimonials';
import { useLiveUpdates } from '@/hooks/useLiveUpdates';

function TestimonialImage({ item }: { item: Testimonial }) {
  const src = '/api/testimonios/' + item.id + '/imagen';
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8]">
      {/* Use the publication-aware variants so withdrawing a review takes effect immediately. */}
      <img
        src={src + '?w=640'}
        srcSet={TESTIMONIAL_IMAGE_WIDTHS.map(width => src + '?w=' + width + ' ' + width + 'w').join(', ')}
        sizes="(min-width: 1280px) 360px, (min-width: 1024px) 30vw, (min-width: 768px) 44vw, 90vw"
        alt={item.texto_alternativo}
        width={800}
        height={600}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-contain"
      />
    </div>
  );
}

export function Testimonials({ initialItems }: { initialItems?: Testimonial[] }) {
  const [items, setItems] = useState<Testimonial[]>(initialItems ?? []);
  const [revision, setRevision] = useState(0);
  useLiveUpdates(
    { resources: ['testimonials'], skipInitialConnect: initialItems !== undefined, deferIdle: initialItems !== undefined },
    () => setRevision(value => value + 1),
  );
  useEffect(() => {
    if (revision === 0 && initialItems !== undefined) return;
    const controller = new AbortController();
    void fetch('/api/testimonios', { signal: controller.signal }).then(async response => {
      if (!response.ok) return;
      const result = await response.json();
      if (!controller.signal.aborted && Array.isArray(result.data)) setItems(result.data);
    }).catch(() => {});
    return () => controller.abort();
  }, [revision, initialItems]);

  return (
    <section className="border-y border-[#E2E7E7] bg-[#F6F8F8]/58 py-20 backdrop-blur-[1px] sm:py-24">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div data-reveal className="max-w-3xl space-y-4">
            <p className="section-eyebrow">Experiencias de nuestros pacientes</p>
            <h2 className="font-title text-4xl font-semibold leading-[1.1] sm:text-5xl">
              La confianza también se comparte
            </h2>
            <p className="font-testimonial text-sm leading-7 text-[#5C4E57] sm:text-base">
              Conoce las experiencias reales compartidas por pacientes en la ficha de Google de CADO Odontología en Calama.
            </p>
          </div>
          <a
            href={CLINIC.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-cado-secondary material-button self-start text-sm font-semibold lg:self-end"
          >
            <span>Leer reseñas de CADO en Google</span>
            <ArrowUpRight className="h-4 w-4 text-[#A14B92]" aria-hidden="true" />
          </a>
        </div>

        {items.length > 0 && (
          <div className="font-testimonial grid items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map(item => (
              <article key={item.id} data-reveal="scale" className="cado-hover-card material-card overflow-hidden rounded-[2rem] p-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold leading-snug text-[#513D49]">{item.titulo}</h3>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F8EFF6] text-[#A14B92]">
                    <Quote className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <TestimonialImage item={item} />
                <details className="mt-4 rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] px-4 py-3 text-xs leading-6 text-[#5C4E57]">
                  <summary className="cursor-pointer font-semibold text-[#8A3D7D]">Leer transcripción</summary>
                  <p className="mt-2 whitespace-pre-wrap">{item.texto_alternativo}</p>
                </details>
                <div className="mt-4 pt-1">
                  <a
                    href={item.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cado-link-sweep text-xs"
                  >
                    <span>Ver reseña original en Google</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
