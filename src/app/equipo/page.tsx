import Image from 'next/image';
import Link from 'next/link';
import { publicMetadata } from '@/lib/seo';
import { ArrowRight, ShieldCheck, Users } from 'lucide-react';
import { JAVIER_PROFILE } from '@/lib/clinic';
import { SavSteps } from '@/components/SavSteps';
import { BrandRhythmPills, BrandShieldMotif } from '@/components/BrandPills';
import { ScrollReveal } from '@/components/ScrollReveal';

export const metadata = publicMetadata({
  path: '/equipo',
  title: 'Conoce a nuestro equipo de odontólogos',
  description: 'Conoce a Javier Beiza, Juan y Oscar, el equipo de CADO en Calama. Atención odontológica cercana, coordinación clínica y cuidado humano.',
});

const team = [
  {
    name: 'Dr. Javier Beiza Ayala',
    role: 'Cirujano Dentista',
    specialty: 'Miedo dental · Urgencias · Exodoncias',
    detail: 'Atención con acompañamiento a pacientes con miedo dental, urgencias y exodoncias. Conoce su enfoque de atención sin juicios y a tu propio ritmo.',
    href: JAVIER_PROFILE,
    initial: 'JB',
    photo: '/brand/diagnostico-digital-cado-calama.webp',
  },
  {
    name: 'Dr. Juan Cruz Mandiola',
    role: 'Especialista en TTM y Dolor Orofacial',
    specialty: 'Articulación ATM · Bruxismo · Dolor facial',
    detail: 'Diagnóstico diferencial del dolor mandibular, muscular y articular basado en evidencia científica y terapias conservadoras personalizadas en Calama.',
    href: '/equipo/dr-juan-cruz-mandiola',
    initial: 'JC',
    photo: null,
  },
  {
    name: 'Dr. Óscar Albanés Hidalgo',
    role: 'Especialista en Endodoncia',
    specialty: 'Tratamientos de conducto · Preservación dental',
    detail: 'Alivio preciso del dolor dental agudo con instrumentación rotatoria moderna y enfoque conservador para salvar tus dientes naturales.',
    href: '/equipo/dr-oscar-albanes-hidalgo',
    initial: 'OA',
    photo: null,
  },
];

export default function TeamPage() {
  return (
    <div id="cado-team" className="cado-dental-canvas text-[#513D49]">
      <ScrollReveal rootId="cado-team" />

      {/* Hero Editorial A+C */}
      <section className="relative overflow-hidden border-b border-[#E2E7E7] bg-[#F6F8F8]/62 px-6 py-16 sm:px-8 sm:py-24">
        <div
          className="cado-aura pointer-events-none absolute -right-24 -top-20 h-96 w-96 rounded-full bg-[#A14B92]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-6xl space-y-6">
          <p className="cado-hero-stagger-1 section-eyebrow">CADO · Centro Avanzado de Dolor Orofacial</p>
          <h1 className="cado-hero-stagger-2 max-w-4xl font-title text-4xl font-semibold leading-[1.08] tracking-[-0.015em] text-balance sm:text-5xl lg:text-6xl">
            Tres profesionales, un mismo compromiso con{' '}
            <span className="relative inline-block">
              <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#A14B92]">
                tu bienestar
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
          <p className="cado-hero-stagger-3 max-w-3xl text-sm leading-8 text-[#5C4E57] sm:text-base">
            Javier, Juan y Óscar conforman el equipo de CADO en Calama. Un espacio de atención coordinada, tecnología digital y escucha activa, donde tu historia y tus tiempos importan.
          </p>
          <BrandRhythmPills orientation="horizontal" className="cado-hero-stagger-4 pt-1" />
        </div>
      </section>

      {/* Grid de Especialistas */}
      <section aria-label="Nuestros odontólogos" className="mx-auto grid max-w-6xl gap-7 px-6 py-16 sm:px-8 md:grid-cols-3">
        {team.map((doctor) => (
          <article
            key={doctor.href}
            data-reveal="scale"
            data-tilt
            data-spotlight
            className="cado-hover-card cado-card-accent cado-spotlight-card material-card flex flex-col overflow-hidden rounded-[2rem] bg-white"
          >
            {doctor.photo ? (
              <div className="relative aspect-[16/10] overflow-hidden bg-[#F6F8F8]">
                <Image
                  src={doctor.photo}
                  alt="El Dr. Javier Beiza explica un diagnóstico dental digital 3D a un paciente en CADO Calama"
                  width={1024}
                  height={576}
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            ) : (
              <div
                className="cado-dental-pattern relative flex aspect-[16/10] flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#F8EFF6] via-white to-[#F6F8F8] p-6"
                aria-hidden="true"
              >
                <div className="absolute right-4 top-4 opacity-85">
                  <BrandShieldMotif className="h-8 w-8" />
                </div>
                <div className="relative flex h-28 w-28 items-center justify-center">
                  <span className="cado-orbit-slow pointer-events-none absolute inset-0 rounded-full border border-dashed border-[#A14B92]/40" />
                  <span className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#A14B92]/25 bg-white font-title text-4xl font-semibold text-[#513D49] shadow-[0_12px_30px_-14px_rgba(161,75,146,0.4)]">
                    {doctor.initial}
                  </span>
                </div>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#E2E7E7] bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#8A3D7D]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Registro SIS Certificado
                </span>
              </div>
            )}

            <div className="flex flex-1 flex-col p-6 sm:p-7">
              <span className="self-start rounded-full bg-[#F8EFF6] px-3 py-1 text-[11px] font-bold text-[#8A3D7D]">
                {doctor.specialty}
              </span>
              <h2 className="mt-3.5 font-title text-3xl font-semibold leading-tight text-[#513D49]">
                {doctor.name}
              </h2>
              <p className="mt-1.5 text-xs font-semibold text-[#5C4E57]">{doctor.role}</p>
              <p className="mt-4 flex-1 text-sm leading-7 text-[#5C4E57]">{doctor.detail}</p>
              <div className="mt-6 border-t border-[#E2E7E7] pt-4">
                <Link href={doctor.href} className="cado-link-sweep text-sm">
                  <span>Conocer perfil completo</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Atención coordinada + Pasos TES/SAV */}
      <section className="mx-auto max-w-6xl space-y-10 px-6 pb-20 sm:px-8">
        <div
          data-reveal
          className="cado-purple-band relative overflow-hidden rounded-[2rem] p-7 text-white shadow-[0_24px_60px_-28px_rgba(161,75,146,0.52)] sm:p-10"
        >
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[#F8EFF6]">
                <Users className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="max-w-2xl">
                <p className="font-script text-xl text-[#F8EFF6]">Trabajo en equipo a tu servicio</p>
                <h2 className="mt-1 font-title text-3xl font-semibold text-white">
                  Especialidades coordinadas y atención humana
                </h2>
                <p className="mt-2.5 text-sm leading-7 text-white/90">
                  El equipo aborda urgencias dentales, endodoncia, trastornos temporomandibulares y dolor orofacial. Conversamos contigo para orientar tu evaluación al profesional y al área que correspondan.
                </p>
              </div>
            </div>
            <Link
              href="/#especialidades"
              className="material-button shrink-0 bg-white text-sm font-semibold text-[#8A3D7D] shadow-md transition hover:bg-[#F8EFF6]"
            >
              <span>Ver áreas clínicas</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div data-reveal>
          <SavSteps />
        </div>
      </section>
    </div>
  );
}
