import Link from 'next/link';
import { ArrowRight, HeartHandshake, Video } from 'lucide-react';
import { SAV_URL, TES_URL } from '@/lib/clinic';

export function SavSteps() {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="cado-hover-card material-card flex flex-col justify-between rounded-[2rem] bg-white p-6 sm:p-7">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92]">
              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-title text-3xl font-semibold text-[#B3BFBF]/70">01</span>
          </div>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-[#8A3D7D]">
            Paso 1 · Tu Espacio Seguro
          </p>
          <h3 className="mt-1.5 font-title text-2xl font-semibold text-[#513D49]">Encuesta TES</h3>
          <p className="mt-2.5 text-sm leading-7 text-[#5C4E57]">
            Cuéntanos qué ambiente prefieres, a qué ritmo quieres avanzar y cómo te gustaría que nos comuniquemos contigo.
          </p>
        </div>
        <div className="mt-6">
          <Link href={TES_URL} className="btn-cado-secondary material-button w-full text-sm font-semibold">
            <span>Completar Encuesta TES</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="cado-hover-card flex flex-col justify-between rounded-[2rem] border border-[#A14B92]/25 bg-[#F8EFF6] p-6 sm:p-7">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#A14B92] text-white">
              <Video className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-title text-3xl font-semibold text-[#A14B92]/35">02</span>
          </div>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-[#8A3D7D]">
            Paso 2 · Sesión de Acercamiento Virtual
          </p>
          <h3 className="mt-1.5 font-title text-2xl font-semibold text-[#513D49]">SAV de 15 minutos</h3>
          <p className="mt-2.5 text-sm leading-7 text-[#5C4E57]">
            Una videollamada en Google Meet para conocernos y resolver tus dudas desde casa, sin sillón dental. Encuesta y reserva en la misma página.
          </p>
        </div>
        <div className="mt-6">
          <Link href={SAV_URL} className="btn-cado-primary material-button w-full text-sm font-semibold">
            <span>Reservar mi SAV de 15 min</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
