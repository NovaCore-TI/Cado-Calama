'use client';

import React, { useState, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { articlePlainText } from "@/lib/article-content";
import { matchesSearchTerms } from "@/lib/text-search";
import type { BlogPost } from '@/context/CadoContext';
import { useLiveUpdates } from '@/hooks/useLiveUpdates';
import {
  BookOpen,
  Search,
  Clock,
  ArrowRight,
  X,
} from 'lucide-react';

const publicationDateFormat = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'America/Santiago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function PublicationTime({ value }: { value: string }) {
  const publishedAt = new Date(value);
  if (Number.isNaN(publishedAt.getTime())) return null;

  return (
    <time dateTime={publishedAt.toISOString()} className="text-[11px] tabular-nums text-[#5C4E57]">
      {publicationDateFormat.format(publishedAt)}
    </time>
  );
}

export default function BlogListing({ initialPosts }: { initialPosts: BlogPost[] }) {
  const [blogPosts, setBlogPosts] = useState(initialPosts);
  const [error, setError] = useState('');
  const sequence = useRef(0);
  const load = useCallback(async (signal?: AbortSignal) => {
    const request = ++sequence.current;
    try {
      const response = await fetch('/api/blog', { cache: 'no-store', signal });
      const result = await response.json();
      if (!response.ok || !result.ok) throw Error();
      if (signal?.aborted || request !== sequence.current) return;
      setBlogPosts(result.data.map((row: Record<string, unknown>) => ({
        id: String(row.id), title: String(row.titulo), slug: String(row.slug), excerpt: String(row.resumen),
        content: String(row.cuerpo), category: row.categoria as BlogPost['category'], author: String(row.autor_nombre),
        readTime: String(row.tiempo_lectura), date: String(row.published_at || ''), published: true,
        coverImage: typeof row.imagen_portada === 'string' && row.imagen_portada ? row.imagen_portada : undefined,
        coverAlt: typeof row.imagen_alt === 'string' && row.imagen_alt ? row.imagen_alt : undefined,
      })));
      setError('');
    } catch {
      if (!signal?.aborted && request === sequence.current) setError('No se pudieron actualizar los artículos. Volveremos a intentarlo automáticamente.');
    }
  }, []);
  useLiveUpdates({ resources: ['blog'], skipInitialConnect: true, deferIdle: true }, () => load());
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const categories = ['Todos', 'Miedo Dental', 'Cuidados', 'Bruxismo', 'Urgencias'];

  const filteredPosts = useMemo(() => {
    return blogPosts.filter((post) => {
      const matchCat = selectedCategory === 'Todos' || post.category === selectedCategory;
      const matchQuery = matchesSearchTerms(
        [post.title, post.excerpt, articlePlainText(post.content)],
        searchQuery,
      );
      return matchCat && matchQuery && post.published;
    });
  }, [blogPosts, selectedCategory, searchQuery]);

  return (
    <div className="cado-dental-canvas text-[#513D49]">
      {/* 1. CABECERA UNIFICADA A+C */}
      <section className="relative overflow-hidden border-b border-[#E2E7E7] bg-[#F6F8F8]/62 px-6 py-14 sm:px-8 sm:py-20">
        <div
          className="cado-aura pointer-events-none absolute -right-24 -top-20 h-80 w-80 rounded-full bg-[#A14B92]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto flex max-w-6xl flex-col justify-between gap-8 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-4">
            <div className="cado-hero-stagger-1 inline-flex items-center gap-2 rounded-full border border-[#E2E7E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#513D49] shadow-sm">
              <BookOpen className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
              <span>Educación sin Miedos</span>
            </div>

            <div className="cado-hero-stagger-2 space-y-1">
              <span className="font-script block text-2xl text-[#A14B92] sm:text-3xl">Artículos y Consejos</span>
              <h1 className="font-title text-4xl font-semibold leading-tight text-[#513D49] sm:text-5xl lg:text-6xl">
                Blog de{' '}
                <span className="relative inline-block">
                  <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#A14B92]">
                    Salud Oral
                  </em>
                  <svg
                    viewBox="0 0 220 14"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1.5 left-0 h-3 w-full text-[#A14B92]/60"
                  >
                    <path
                      d="M3 10.5C58 3.5 148 2.5 217 9.5"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      className="cado-brush-draw"
                    />
                  </svg>
                </span>{' '}
                en Calama
              </h1>
            </div>

            <p className="cado-hero-stagger-3 text-sm leading-7 text-[#5C4E57] sm:text-base">
              {blogPosts.some(post => post.published)
                ? 'Artículos educativos revisados por el equipo clínico de CADO sobre dolor orofacial, miedo dental, bruxismo y cuidados postoperatorios.'
                : 'Este espacio reúne contenido educativo sobre salud oral. Las publicaciones se mostrarán cuando el equipo clínico revise y apruebe sus textos.'}
            </p>
          </div>

          {/* BUSCADOR DE ARTÍCULOS */}
          <div className="cado-hero-stagger-4 relative w-full font-sans md:w-80">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#766C75]" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Buscar artículos"
              placeholder="Buscar artículos..."
              className="w-full rounded-full border border-[#C6CFD0] bg-white py-3 pl-10 pr-10 text-xs text-[#513D49] shadow-sm focus:border-[#A14B92] focus:outline-none sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#766C75] hover:bg-[#F6F8F8]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-10 px-6 py-12 pb-24 sm:px-8 sm:py-16">
        {/* 2. CATEGORÍAS */}
        <div className="flex flex-wrap gap-2 text-xs font-sans">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={selectedCategory === cat}
              onClick={() => setSelectedCategory(cat)}
              className="material-option rounded-full px-4 font-semibold"
            >
              {cat}
            </button>
          ))}
        </div>

        <p role="status" className={error ? 'text-sm text-[#5C4E57]' : 'sr-only'}>
          {error || `${filteredPosts.length} artículos encontrados.`}
        </p>

        {/* 3. GRID DE ARTÍCULOS */}
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filteredPosts.length === 0 ? (
            <div className="material-card-tonal col-span-full space-y-4 rounded-[2rem] p-8 text-center sm:p-12">
              <p className="text-sm font-medium text-[#5C4E57]">
                {blogPosts.some(post => post.published)
                  ? 'No se encontraron artículos en esta categoría o búsqueda.'
                  : 'Los artículos educativos estarán disponibles después de su revisión profesional.'}
              </p>
              {(selectedCategory !== 'Todos' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => { setSelectedCategory('Todos'); setSearchQuery(''); }}
                  className="btn-cado-secondary material-button text-xs font-semibold"
                >
                  Restablecer filtros
                </button>
              )}
            </div>
          ) : (
            filteredPosts.map((post) => (
              <article
                key={post.id}
                className="cado-hover-card cado-card-accent material-card flex min-w-0 flex-col justify-between overflow-hidden rounded-[2rem] bg-white"
              >
                {post.coverImage && (
                  <div className="overflow-hidden border-b border-[#E2E7E7] bg-[#F6F8F8]">
                    <img
                      src={post.coverImage}
                      alt={post.coverAlt || post.title}
                      width={640}
                      height={360}
                      loading="lazy"
                      className="aspect-[16/9] w-full object-cover"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col justify-between space-y-5 p-6 sm:p-7">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-sans">
                      <span className="rounded-full bg-[#F8EFF6] px-3 py-1 font-bold uppercase tracking-wider text-[#8A3D7D]">
                        {post.category}
                      </span>
                      <span className="flex items-center gap-1 text-[#5C4E57]">
                        <Clock className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
                        <span>{post.readTime}</span>
                      </span>
                    </div>

                    <h2 className="font-title text-2xl font-semibold leading-snug text-[#513D49]">
                      {post.title}
                    </h2>

                    <p className="line-clamp-3 text-xs leading-6 text-[#5C4E57] sm:text-sm">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 border-t border-[#E2E7E7] pt-4 font-sans">
                    <PublicationTime value={post.date} />
                    <Link
                      href={`/blog/${post.slug}`}
                      className="cado-link-sweep ml-auto shrink-0 text-xs"
                    >
                      <span>Leer artículo</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
