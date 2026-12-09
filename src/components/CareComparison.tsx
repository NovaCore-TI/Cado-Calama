import Link from 'next/link';
import { ArrowRight, CheckCircle2, Minus } from 'lucide-react';
import { TES_URL } from '@/lib/clinic';

const contrasts = [
  {
    axis: 'Tiempo y escucha',
    traditional: 'Consultas breves y apuradas donde apenas alcanzas a explicar tu historia o tus dudas.',
    cado: 'Citas extendidas sin prisas. Escuchamos el origen de tu dolor y tus tiempos antes de revisar.',
  },
  {
    axis: 'Miedo y control en box',
    traditional: 'Sensación de perder el control en el sillón o temor a recibir reproches por años sin consultar.',
    cado: 'Entorno 100% libre de juicios con el Pacto de la Mano Levantada para pausar al instante.',
  },
  {
    axis: 'Diagnóstico del dolor',
    traditional: 'Soluciones temporales que no distinguen si la molestia es dental, articular, muscular o neural.',
    cado: 'Diagnóstico diferencial coordinado entre urgencias, endodoncia y especialistas en TTM / Dolor Orofacial.',
  },
  {
    axis: 'Primer acercamiento',
    traditional: 'Llegar directo a una consulta sin conocer al doctor ni poder anticipar tus necesidades de confort.',
    cado: 'Encuesta TES + videollamada opcional SAV de 15 min desde tu casa para conocernos con tranquilidad.',
  },
] as const;

export function CareComparison() {
  return (
    <section
      aria-labelledby="care-comparison-heading"
      className="relative border-y border-[#E2E7E7] bg-[#F6F8F8]/58 py-20 backdrop-blur-[1px] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <div className="mb-12 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div data-reveal className="space-y-4">
            <p className="section-eyebrow">Una forma distinta de cuidar</p>
            <h2
              id="care-comparison-heading"
              className="font-title text-4xl font-semibold leading-[1.08] tracking-[-0.015em] text-[#513D49] text-balance sm:text-5xl"
            >
              Lo que suele alejarte del dentista vs.{' '}
              <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#A14B92]">
                la experiencia CADO
              </em>
            </h2>
          </div>
          <p data-reveal className="text-sm leading-8 text-[#5C4E57] sm:text-base">
            Diseñamos cada detalle de nuestra clínica en Calama para reemplazar la incertidumbre y el apuro por claridad clínica y respeto genuino.
          </p>
        </div>

        {/* Tabla editorial estilo Cartesian (líneas finas de 1px + contraste blanco/morado) */}
        <div
          data-reveal="scale"
          className="overflow-hidden rounded-[2.2rem] border border-[#E2E7E7] bg-white shadow-[0_24px_60px_-30px_rgba(81,61,73,0.16)]"
        >
          <div className="hidden grid-cols-[0.85fr_1fr_1.15fr] border-b border-[#E2E7E7] text-xs font-bold uppercase tracking-[0.16em] md:grid">
            <div className="px-7 py-4 text-[#5C4E57]">Dimensión</div>
            <div className="border-l border-[#E2E7E7] bg-[#F6F8F8] px-7 py-4 text-[#5C4E57]">
              Experiencia habitual
            </div>
            <div className="border-l border-[#A14B92]/25 bg-[#F8EFF6] px-7 py-4 text-[#8A3D7D]">
              En CADO Odontología
            </div>
          </div>

          <div className="divide-y divide-[#E2E7E7]">
            {contrasts.map((row, idx) => (
              <div
                key={row.axis}
                className="grid md:grid-cols-[0.85fr_1fr_1.15fr]"
              >
                <div className="flex items-center gap-3 px-6 py-5 sm:px-7">
                  <span className="font-title text-2xl font-semibold text-[#B3BFBF]">
                    0{idx + 1}
                  </span>
                  <h3 className="font-title text-2xl font-semibold leading-snug text-[#513D49]">
                    {row.axis}
                  </h3>
                </div>

                <div className="border-t border-[#E2E7E7] bg-[#F6F8F8]/75 px-6 py-5 text-sm leading-7 text-[#5C4E57] md:border-l md:border-t-0 sm:px-7">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#766C75] md:hidden">
                    Experiencia habitual
                  </p>
                  <div className="flex items-start gap-2.5">
                    <Minus className="mt-1.5 h-3.5 w-3.5 shrink-0 text-[#B3BFBF]" aria-hidden="true" />
                    <span>{row.traditional}</span>
                  </div>
                </div>

                <div className="border-t border-[#A14B92]/20 bg-[#F8EFF6]/45 px-6 py-5 text-sm leading-7 text-[#513D49] md:border-l md:border-t-0 sm:px-7">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A3D7D] md:hidden">
                    En CADO Odontología
                  </p>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                    <span className="font-medium">{row.cado}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-start justify-between gap-4 border-t border-[#E2E7E7] bg-white px-6 py-5 sm:flex-row sm:items-center sm:px-7">
            <p className="font-script text-xl text-[#A14B92] sm:text-2xl">
              Tu ritmo y tu tranquilidad siempre van primero.
            </p>
            <Link href={TES_URL} className="btn-cado-primary material-button shrink-0 text-xs font-semibold sm:text-sm">
              <span>Probar la Encuesta TES</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
