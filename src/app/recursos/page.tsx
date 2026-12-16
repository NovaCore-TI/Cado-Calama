import Link from 'next/link';
import { ArrowRight, BookOpen, Sparkles } from 'lucide-react';
import { GuideLibrary, type GuideItem } from '@/components/GuideLibrary';
import { BrandRhythmPills } from '@/components/BrandPills';
import { guideFileName, readGuides, renderGuide } from '@/lib/guides';

async function loadInitialGuides(): Promise<GuideItem[] | undefined> {
  try {
    const guides = await readGuides(false);
    return await Promise.all(
      guides.map(async guide => {
        const pdf = await renderGuide(guide);
        return { ...guide, fileName: guideFileName(guide), pages: pdf.pages, bytes: pdf.bytes.length };
      }),
    );
  } catch {
    return undefined;
  }
}

export default async function RecursosPage() {
  const initialGuides = await loadInitialGuides();
  return (
    <div className="cado-dental-canvas min-h-[70vh] text-[#513D49]">
      {/* Cabecera unificada A+C */}
      <section className="relative overflow-hidden border-b border-[#E2E7E7] bg-[#F6F8F8]/62 px-6 py-14 sm:px-8 sm:py-20">
        <div
          className="cado-aura pointer-events-none absolute -right-24 -top-20 h-80 w-80 rounded-full bg-[#A14B92]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-8">
          <div className="max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E2E7E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#513D49] shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
              <span>Biblioteca Pública de Guías Clínicas PDF</span>
            </div>
            <h1 className="font-title text-4xl font-semibold leading-[1.08] tracking-[-0.015em] sm:text-5xl lg:text-6xl">
              Información adicional para{' '}
              <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#A14B92]">
                acompañarte
              </em>
            </h1>
            <p className="text-sm leading-8 text-[#5C4E57] sm:text-base">
              Descarga gratuitamente nuestras guías clínicas en formato PDF optimizadas para lectura en celular y computador sobre cuidados postoperatorios, manejo de urgencias y preparación sin ansiedad.
            </p>
          </div>
          <BrandRhythmPills className="hidden shrink-0 md:flex" />
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 py-14 sm:px-8 sm:py-16">
        <GuideLibrary initialGuides={initialGuides} />

        <div className="cado-purple-band relative mt-14 overflow-hidden rounded-[2.2rem] p-7 text-white shadow-[0_24px_60px_-28px_rgba(161,75,146,0.5)] sm:p-9">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[#F8EFF6]">
                <BookOpen className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="font-script text-xl text-[#F8EFF6]">Acompañamiento directo</p>
                <h2 className="mt-0.5 font-title text-2xl font-semibold text-white sm:text-3xl">
                  ¿Buscas orientación personalizada ahora?
                </h2>
                <p className="mt-1.5 text-sm leading-6 text-white/90">
                  Puedes consultar nuestras preguntas frecuentes interactivas o completar la Encuesta TES.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/faq"
                className="material-button border border-white/30 bg-white/10 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <span>Preguntas frecuentes</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/agendar"
                className="material-button bg-white text-xs font-semibold text-[#8A3D7D] shadow-md transition hover:bg-[#F8EFF6]"
              >
                <span>Encuesta TES y SAV</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
