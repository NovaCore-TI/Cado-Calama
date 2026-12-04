'use client';

import React, { useState, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { articlePlainText } from "@/lib/article-content";
import type { BlogPost } from '@/context/CadoContext';
import { useLiveUpdates } from '@/hooks/useLiveUpdates';
import {
  BookOpen,
  Search,
  Clock,
  ArrowRight,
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
    <time dateTime={publishedAt.toISOString()} className="text-[11px] tabular-nums text-gray-600">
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
  useLiveUpdates({ resources: ['blog'], skipInitialConnect: true }, () => load());
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const categories = ['Todos', 'Miedo Dental', 'Cuidados', 'Bruxismo', 'Urgencias'];

  const filteredPosts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return blogPosts.filter((post) => {
      const matchCat = selectedCategory === 'Todos' || post.category === selectedCategory;
      const matchQuery =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        articlePlainText(post.content).toLowerCase().includes(q);
      return matchCat && matchQuery && post.published;
    });
  }, [blogPosts, selectedCategory, searchQuery]);

  return (
    <div className="bg-white text-gray-800 space-y-10 sm:space-y-14 pb-24 max-w-5xl mx-auto px-6 pt-10 sm:pt-14">

      {/* 1. HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E2E7E7] pb-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F6F8F8] border border-[#B3BFBF] text-xs font-semibold text-[#513D49]">
            <BookOpen className="w-3.5 h-3.5 text-[#A14B92]" />
            <span>Educación sin Miedos</span>
          </div>

          <div className="space-y-1">
            <span className="font-script text-2xl text-[#A14B92] block">Artículos y Consejos</span>
            <h1 className="font-title font-bold text-3xl sm:text-4xl text-[#513D49]">
              Blog de Salud Oral en Calama
            </h1>
          </div>

          <p className="text-xs sm:text-sm text-gray-600 max-w-xl font-sans">
            {blogPosts.some(post => post.published)
              ? 'Artículos educativos revisados por el equipo clínico de CADO sobre dolor orofacial, miedo dental, bruxismo y cuidados postoperatorios.'
              : 'Este espacio reúne contenido educativo sobre salud oral. Las publicaciones se mostrarán cuando el equipo clínico revise y apruebe sus textos.'}
          </p>
        </div>

        {/* BUSCADOR DE ARTÍCULOS */}
        <div className="relative w-full md:w-72 font-sans">
          <Search className="w-4 h-4 text-gray-600 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Buscar artículos"
            placeholder="Buscar artículos..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#B3BFBF] text-xs text-[#513D49] focus:outline-none focus:ring-2 focus:ring-[#A14B92]/30 bg-white"
          />
        </div>
      </div>

      {/* 2. CATEGORÍAS */}
      <div className="flex flex-wrap gap-2 text-xs font-sans">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            aria-pressed={selectedCategory === cat}
            onClick={() => setSelectedCategory(cat)}
            className="material-option font-semibold"
          >
            {cat}
          </button>
        ))}
      </div>

      <p role="status" className={error ? 'text-sm text-[#665D66]' : 'sr-only'}>{error || `${filteredPosts.length} artículos encontrados.`}</p>
      {/* 3. GRID DE ARTÍCULOS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {filteredPosts.length === 0 ? (
          <div className="material-card-tonal col-span-full space-y-2 rounded-3xl p-6 text-center sm:p-12">
            <p className="text-sm text-gray-600 font-medium font-sans">
              {blogPosts.some(post => post.published) ? 'No se encontraron artículos en esta categoría o búsqueda.' : 'Los artículos educativos estarán disponibles después de su revisión profesional.'}
            </p>
            <button
              type="button"
              onClick={() => { setSelectedCategory('Todos'); setSearchQuery(''); }}
              className="text-xs text-[#A14B92] font-bold hover:underline font-sans"
            >
              Restablecer filtros
            </button>
          </div>
        ) : (
          filteredPosts.map((post) => (
            <article
              key={post.id}
              className="material-card flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl"
            >
              {post.coverImage && (
                <img
                  src={post.coverImage}
                  alt={post.coverAlt || post.title}
                  width={640}
                  height={360}
                  loading="lazy"
                  className="aspect-[16/9] w-full border-b border-[#E2E7E7] object-cover"
                />
              )}
              <div className="flex flex-1 flex-col justify-between space-y-4 p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] font-sans">
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-[#A14B92] font-bold uppercase tracking-wider border border-purple-200">
                    {post.category}
                  </span>
                  <span className="text-gray-600 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{post.readTime}</span>
                  </span>
                </div>

                <h2 className="font-title font-bold text-lg text-[#513D49] leading-snug">
                  {post.title}
                </h2>

                <p className="text-xs text-gray-600 leading-relaxed line-clamp-3 font-sans">
                  {post.excerpt}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E2E7E7] flex items-center gap-2 font-sans">
                <PublicationTime value={post.date} />
                <Link
                  href={`/blog/${post.slug}`}
                  className="ml-auto flex shrink-0 items-center gap-1 text-xs font-bold text-[#A14B92] hover:underline"
                >
                  <span>Leer</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              </div>
            </article>
          ))
        )}
      </div>

    </div>
  );
}
