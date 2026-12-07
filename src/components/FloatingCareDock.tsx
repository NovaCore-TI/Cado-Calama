'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUp, HeartHandshake } from 'lucide-react';
import { TES_URL, whatsappUrl } from '@/lib/clinic';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';

export function FloatingCareDock() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const visibleRef = useRef(false);

  const hiddenRoute = pathname.startsWith('/admin') || pathname.startsWith('/agendar');

  useEffect(() => {
    if (hiddenRoute) {
      visibleRef.current = false;
      setVisible(false);
      return;
    }

    let frame = 0;
    const check = () => {
      frame = 0;
      const next = window.scrollY > 420;
      if (next !== visibleRef.current) {
        visibleRef.current = next;
        setVisible(next);
      }
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(check);
    };

    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, [hiddenRoute]);

  if (hiddenRoute) return null;

  return (
    <aside
      aria-label="Accesos rápidos de atención CADO"
      aria-hidden={!visible || undefined}
      className={`fixed bottom-4 right-4 z-30 transition-all duration-300 sm:bottom-6 sm:right-6 ${
        visible
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-4 opacity-0'
      }`}
    >
      <div className="flex items-center gap-1.5 rounded-full border border-[#E2E7E7] bg-white/95 p-1.5 shadow-[0_18px_48px_-14px_rgba(81,61,73,0.34)] backdrop-blur-xl">
        <a
          href={whatsappUrl('Hola equipo de CADO Calama, les escribo desde la página web. Me gustaría consultar por disponibilidad para una atención.')}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={visible ? 0 : -1}
          aria-label="Contactar a CADO por WhatsApp (abre otra pestaña)"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-emerald-700 px-3.5 text-xs font-semibold text-white transition hover:bg-emerald-800 sm:px-4"
        >
          <WhatsAppIcon className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>

        <Link
          href={TES_URL}
          tabIndex={visible ? 0 : -1}
          className="btn-cado-primary inline-flex h-11 min-h-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold sm:px-4"
        >
          <HeartHandshake className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>TES + SAV</span>
        </Link>

        <button
          type="button"
          tabIndex={visible ? 0 : -1}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Volver al inicio de la página"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E2E7E7] bg-[#F6F8F8] text-[#513D49] transition hover:border-[#A14B92] hover:bg-[#F8EFF6] hover:text-[#8A3D7D]"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
