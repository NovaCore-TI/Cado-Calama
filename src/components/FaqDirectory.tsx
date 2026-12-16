'use client';

import { useState, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { FaqItem } from '@/lib/faqs';
import { CLINIC, whatsappUrl } from '@/lib/clinic';
import { useLiveUpdates } from '@/hooks/useLiveUpdates';
import { matchesSearchTerms } from '@/lib/text-search';
import { BrandRhythmPills } from '@/components/BrandPills';
import {
  Search,
  X,
  ChevronDown,
  HelpCircle,
  MessageCircle,
} from 'lucide-react';

export function FaqDirectory({ items }: { items: FaqItem[] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [openIds, setOpenIds] = useState<number[]>(() => items.slice(0, 2).map((item) => item.id));
  const searchInput = useRef<HTMLInputElement>(null);
  const router = useRouter();
  useLiveUpdates({ resources: ['faq'], pollMs: 60_000, skipInitialConnect: true, deferIdle: true }, () => router.refresh());

  const toggleAccordion = (id: number) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredFaqs = useMemo(() => {
    return items.filter((item) => {
      const matchesCategory = selectedCategory === 'todas' || item.category === selectedCategory;
      // Ignora tildes y mayúsculas, y acepta las palabras en cualquier orden (CADO-43).
      const matchesSearch = matchesSearchTerms([item.q, item.a], searchTerm);
      return matchesCategory && matchesSearch;
    });
  }, [items, searchTerm, selectedCategory]);

  return (
    <div className="cado-dental-canvas text-[#513D49]">
      {/* 1. CABECERA UNIFICADA A+C */}
      <section className="relative overflow-hidden border-b border-[#E2E7E7] bg-[#F6F8F8]/62 px-6 py-14 sm:px-8 sm:py-20">
        <div
          className="cado-aura pointer-events-none absolute -right-24 -top-20 h-80 w-80 rounded-full bg-[#A14B92]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-4xl space-y-6 text-center">
          <div className="cado-hero-stagger-1 inline-flex items-center gap-2 rounded-full border border-[#E2E7E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#513D49] shadow-sm">
            <HelpCircle className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
            <span>Claridad y Confianza Bioética</span>
          </div>

          <div className="cado-hero-stagger-2 space-y-1">
            <span className="font-script block text-2xl text-[#A14B92] sm:text-3xl">
              Despeja tus Dudas
            </span>
            <h1 className="font-title text-4xl font-semibold leading-tight text-[#513D49] sm:text-5xl lg:text-6xl">
              Preguntas{' '}
              <span className="relative inline-block">
                <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#A14B92]">
                  Frecuentes
                </em>
                <svg
                  viewBox="0 0 240 14"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1.5 left-0 h-3 w-full text-[#A14B92]/60"
                >
                  <path
                    d="M3 10.5C64 3.5 162 2.5 237 9.5"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    className="cado-brush-draw"
                  />
                </svg>
              </span>
            </h1>
          </div>

          <p className="cado-hero-stagger-3 mx-auto max-w-2xl text-sm leading-7 text-[#5C4E57] sm:text-base">
            Respuestas transparentes sobre dolor, fobia dental, horarios vespertinos, anestesia y privacidad de tus datos en Calama.
          </p>

          {/* 2. BUSCADOR INTERACTIVO EN TIEMPO REAL */}
          <div className="cado-hero-stagger-4 relative mx-auto max-w-2xl pt-2 font-sans">
            <Search className="pointer-events-none absolute left-4 top-1/2 mt-1 h-5 w-5 -translate-y-1/2 text-[#766C75]" aria-hidden="true" />
            <input
              ref={searchInput}
              type="text"
              aria-label="Buscar preguntas frecuentes"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Busca por palabra clave (ej: dolor, fobia, RUT, turnos, Dentalink, Meet)..."
              className="w-full rounded-full border border-[#C6CFD0] bg-white py-3.5 pl-12 pr-11 text-xs text-[#513D49] shadow-sm focus:border-[#A14B92] focus:outline-none sm:text-sm"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  searchInput.current?.focus();
                }}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 mt-1 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#766C75] hover:bg-[#F6F8F8]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-10 px-6 py-12 pb-24 sm:px-8 sm:py-16">
        {/* 3. FILTROS POR CATEGORÍA */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-sans">
          {[
            { id: 'todas', label: 'Todas las Preguntas' },
            { id: 'miedo', label: 'Miedo y Ansiedad Dental' },
            { id: 'vespertino', label: 'Horarios Vespertinos' },
            { id: 'dentalink', label: 'Dentalink y Pagos' },
            { id: 'procedimientos', label: 'Tratamientos y Anestesia' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={selectedCategory === cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className="material-option rounded-full px-4 font-medium"
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* 4. LISTA DE ACORDEONES */}
        <p role="status" className="sr-only">{filteredFaqs.length} preguntas encontradas.</p>
        <div className="space-y-3.5 font-sans">
          {filteredFaqs.length === 0 ? (
            <div className="material-card-tonal space-y-4 rounded-[2rem] p-8 text-center">
              <p className="text-sm text-[#5C4E57]">
                {searchTerm.trim() ? (
                  <>No encontramos preguntas que coincidan con <strong>«{searchTerm.trim()}»</strong>.</>
                ) : (
                  'No hay preguntas registradas en esta categoría.'
                )}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {(searchTerm.trim() || selectedCategory !== 'todas') && (
                  <button
                    type="button"
                    onClick={() => { setSearchTerm(''); setSelectedCategory('todas'); }}
                    className="btn-cado-secondary material-button text-xs font-semibold"
                  >
                    Ver todas las preguntas
                  </button>
                )}
                <a
                  href={whatsappUrl('Hola Dr. Javier Beiza, revisé las preguntas frecuentes en la web de CADO Calama y me quedó una duda que quería consultarle: ')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="material-button bg-emerald-800 text-xs font-bold text-white hover:bg-emerald-900"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Preguntarle directamente al Dr. Beiza por WhatsApp ({CLINIC.phones[0].display})</span>
                </a>
              </div>
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const isOpen = openIds.includes(faq.id);
              return (
                <div
                  key={faq.id}
                  className={`material-card overflow-hidden rounded-3xl transition-colors ${isOpen ? 'border-[#A14B92]/40' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => toggleAccordion(faq.id)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${faq.id}`}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left transition-colors hover:bg-[#F6F8F8]/70 focus-visible:-outline-offset-4 sm:p-6"
                  >
                    <span className="font-title text-lg font-semibold leading-snug text-[#513D49] sm:text-xl">
                      {faq.q}
                    </span>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                        isOpen ? 'bg-[#A14B92] text-white' : 'bg-[#F8EFF6] text-[#A14B92]'
                      }`}
                    >
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </span>
                  </button>

                  <div
                    id={`faq-answer-${faq.id}`}
                    hidden={!isOpen}
                    className="cado-flow-enter border-t border-[#E2E7E7] bg-[#F6F8F8] px-5 pb-6 pt-4 text-sm leading-7 text-[#5C4E57] sm:px-6"
                  >
                    <p>{faq.a}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 5. BANNER DE SOPORTE EN MORADO CADO */}
        <div className="cado-purple-band relative overflow-hidden rounded-[2.2rem] p-7 text-white shadow-[0_24px_60px_-28px_rgba(161,75,146,0.5)] sm:p-9">
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
            <div className="space-y-2 text-center sm:text-left">
              <span className="font-script block text-2xl text-[#F8EFF6]">
                Atención Personalizada en Calama
              </span>
              <h2 className="font-title text-2xl font-semibold text-white sm:text-3xl">
                ¿Tienes alguna consulta especial que no aparece aquí?
              </h2>
              <p className="max-w-md text-xs leading-6 text-white/90 sm:text-sm">
                El Dr. Javier Beiza responde personalmente dudas previas para que asistas con total tranquilidad.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <a
                href={whatsappUrl('Hola Dr. Javier Beiza, estuve viendo las preguntas frecuentes en la web de CADO Calama y tengo una consulta antes de agendar: ')}
                target="_blank"
                rel="noopener noreferrer"
                className="material-button shrink-0 bg-white text-xs font-bold text-[#8A3D7D] shadow-md transition hover:bg-[#F8EFF6] sm:text-sm"
              >
                <MessageCircle className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>Escribir por WhatsApp</span>
              </a>
              <BrandRhythmPills className="hidden shrink-0 md:flex" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
