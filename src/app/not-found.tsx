import Link from 'next/link';
import { CLINIC, whatsappUrl } from '@/lib/clinic';
import { BrandRhythmPills } from '@/components/BrandPills';
import {
  ArrowRight,
  Calendar,
  Compass,
  Home,
  MessageCircle,
  PhoneCall,
} from 'lucide-react';

export default function NotFound() {
  return (
    <div className="relative flex min-h-[75vh] items-center justify-center overflow-hidden bg-[#F6F8F8] px-6 py-20 text-[#513D49]">
      <div
        className="cado-aura pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#A14B92]/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-2xl space-y-8 text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-[#A14B92]/20 bg-[#F8EFF6] text-[#A14B92] shadow-sm">
          <Compass className="h-10 w-10" aria-hidden="true" />
        </span>

        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E2E7E7] bg-white px-3.5 py-1 text-xs font-semibold text-[#513D49] shadow-sm">
            <span>Error 404 · Enlace no encontrado</span>
          </div>

          <h1 className="font-title text-4xl font-semibold text-[#513D49] text-balance sm:text-5xl">
            Volvamos a un camino conocido
          </h1>

          <p className="mx-auto max-w-lg text-sm leading-relaxed text-[#5C4E57] sm:text-base">
            La página que buscas no existe o ha sido trasladada a una nueva sección. Puedes explorar los accesos directos principales de CADO Odontología en Calama:
          </p>
          <div className="pt-1">
            <BrandRhythmPills orientation="horizontal" />
          </div>
        </div>

        {/* ACCESOS RÁPIDOS */}
        <div className="grid gap-3.5 text-left sm:grid-cols-2">
          <Link
            href="/"
            className="cado-hover-card material-card flex items-center gap-3.5 rounded-2xl p-4"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8EFF6] text-[#A14B92]">
              <Home className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <strong className="block text-sm font-semibold text-[#513D49]">Página de Inicio</strong>
              <span className="text-xs text-[#5C4E57]">Conoce nuestra propuesta clínica</span>
            </div>
          </Link>

          <Link
            href="/agendar"
            className="cado-hover-card material-card flex items-center gap-3.5 rounded-2xl p-4"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8EFF6] text-[#A14B92]">
              <Calendar className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <strong className="block text-sm font-semibold text-[#513D49]">Orientación Virtual</strong>
              <span className="text-xs text-[#5C4E57]">Encuesta TES y reserva SAV</span>
            </div>
          </Link>

          <Link
            href="/urgencias"
            className="cado-hover-card flex items-center gap-3.5 rounded-2xl border border-[#9F2135]/25 bg-[#FFF5F6] p-4 transition hover:border-[#9F2135]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-[#9F2135]">
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <strong className="block text-sm font-semibold text-[#6E1221]">Urgencias Dentales</strong>
              <span className="text-xs text-[#9F2135]">Triage y contacto prioritario</span>
            </div>
          </Link>

          <a
            href={whatsappUrl('Hola Dr. Javier Beiza, le escribo desde la web de CADO Calama porque necesito orientación para encontrar una hora o información.')}
            target="_blank"
            rel="noopener noreferrer"
            className="cado-hover-card material-card flex items-center gap-3.5 rounded-2xl p-4"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <strong className="block text-sm font-semibold text-[#513D49]">WhatsApp Directo</strong>
              <span className="text-xs text-[#5C4E57]">{CLINIC.phones[0].display}</span>
            </div>
          </a>
        </div>

        <div className="pt-2">
          <Link
            href="/"
            className="btn-cado-primary material-button text-xs font-semibold"
          >
            <span>Volver a la portada principal</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
