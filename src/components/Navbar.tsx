'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, X, MapPin, HeartHandshake } from 'lucide-react';
import { CLINIC, JAVIER_PROFILE, TES_URL, whatsappUrl } from '@/lib/clinic';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';
import { ScrollProgressBar } from '@/components/ScrollProgressBar';

const primaryLinks = [
  { label: 'Inicio', path: '/' },
  { label: 'Urgencias', path: '/urgencias' },
  { label: 'Equipo', path: '/equipo' },
  { label: 'Guía para pacientes', path: '/recursos' },
  { label: 'Blog', path: '/blog' },
  { label: 'Preguntas', path: '/faq' },
  { label: 'Contacto', path: '/contacto' },
];

const specialtyLinks = [
  {
    label: 'Dolor orofacial',
    detail: 'Evaluación integral dental, muscular y articular',
    path: '/dolor-orofacial',
  },
  {
    label: 'Endodoncia',
    detail: 'Tratamiento de conducto y preservación dental',
    path: '/endodoncia-calama',
  },
  {
    label: 'TTM y bruxismo',
    detail: 'Mandíbula, articulación ATM y tensión muscular',
    path: '/trastornos-ttm-bruxismo',
  },
  {
    label: 'Pacientes con miedo',
    detail: 'Método sin juicios, TES y SAV · Dr. Javier Beiza',
    path: JAVIER_PROFILE,
  },
];

export const Navbar = () => {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [specialtiesOpen, setSpecialtiesOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const scrolledRef = useRef(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const [navLens, setNavLens] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const isSpecialtyActive = specialtyLinks.some((item) => pathname === item.path);

  const moveNavLensTo = useCallback((el: HTMLElement | null) => {
    const container = navRef.current;
    if (!container || !el) return;
    const containerRect = container.getBoundingClientRect();
    const targetRect = el.getBoundingClientRect();
    if (targetRect.width <= 0) return;
    setNavLens({
      left: targetRect.left - containerRect.left,
      width: targetRect.width,
      ready: true,
    });
  }, []);

  const syncActiveNavLens = useCallback(() => {
    const container = navRef.current;
    if (!container) return;
    const activeEl =
      container.querySelector<HTMLElement>('[data-nav-open="true"]') ??
      container.querySelector<HTMLElement>('[data-nav-active="true"]');
    if (activeEl) {
      moveNavLensTo(activeEl);
    } else {
      setNavLens((prev) => (prev.ready ? { ...prev, ready: false } : prev));
    }
  }, [moveNavLensTo]);

  useEffect(() => {
    syncActiveNavLens();
    const onResize = () => syncActiveNavLens();
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [pathname, specialtiesOpen, syncActiveNavLens]);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const next = window.scrollY > 24;
      if (next !== scrolledRef.current) {
        scrolledRef.current = next;
        setScrolled(next);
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
  }, []);

  useEffect(() => {
    setOpen(false);
    setSpecialtiesOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open && !specialtiesOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (specialtiesOpen) setSpecialtiesOpen(false);
      if (open) {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (specialtiesOpen && dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setSpecialtiesOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open, specialtiesOpen]);

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-xl transition-all duration-300 ${
        scrolled
          ? 'border-[#E2E7E7] bg-white/92 shadow-[0_14px_34px_-22px_rgba(81,61,73,0.42)]'
          : 'border-[#E2E7E7]/85 bg-white/96 shadow-[0_6px_24px_-18px_rgba(81,61,73,0.2)]'
      }`}
    >
      {/* Barra superior Deep Plum (5% estructura de marca) */}
      <div className="bg-[#513D49] px-4 py-2 text-white sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-5 gap-y-1.5 text-[11px] font-medium">
          <a
            href={CLINIC.directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-6 items-center gap-1.5 text-white/95 hover:text-white hover:underline focus-visible:outline-white"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#F8EFF6]" aria-hidden="true" />
            <span>Vivar #1580, Of. 203 · Calama</span>
            <span className="sr-only"> (Google Maps, abre otra pestaña)</span>
          </a>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {CLINIC.phones.map((phone, index) => (
              <a
                key={phone.number}
                href={whatsappUrl(
                  `Hola ${phone.name}, vi su contacto en la web de CADO Calama y me gustaría hacer una consulta para coordinar una evaluación.`,
                  phone.number,
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`WhatsApp de ${phone.name}, ${phone.display} (abre otra pestaña)`}
                className={`${index > 0 ? 'hidden sm:inline-flex' : 'inline-flex'} min-h-6 items-center gap-1.5 text-white/95 hover:text-white hover:underline focus-visible:outline-white`}
              >
                <WhatsAppIcon className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                <span>
                  {phone.name} · {phone.display}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Barra principal */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-8 sm:py-3">
        <Link href="/" aria-label="CADO · Inicio" className="shrink-0 rounded-xl transition-opacity hover:opacity-90">
          <Image
            src="/brand/image2.png"
            alt="CADO Centro Avanzado de Dolor Orofacial Calama"
            width={220}
            height={74}
            priority
            className="h-10 w-auto object-contain sm:h-12 md:h-14"
          />
        </Link>

        <nav
          ref={navRef}
          aria-label="Navegación principal"
          onMouseLeave={syncActiveNavLens}
          className="cado-liquid-capsule relative hidden items-center gap-0.5 rounded-full p-1 text-xs font-medium text-[#513D49] lg:flex xl:gap-1"
        >
          <span
            aria-hidden="true"
            className="cado-liquid-lens inset-y-1 left-0 z-0"
            style={{
              transform: `translate3d(${navLens.left}px, 0, 0)`,
              width: `${navLens.width}px`,
              opacity: navLens.ready ? 1 : 0,
            }}
          />

          <Link
            href="/"
            aria-current={pathname === '/' ? 'page' : undefined}
            data-nav-active={pathname === '/' ? 'true' : undefined}
            onMouseEnter={(e) => moveNavLensTo(e.currentTarget)}
            onFocus={(e) => moveNavLensTo(e.currentTarget)}
            className={`relative z-10 whitespace-nowrap rounded-full px-2.5 py-2 transition-colors xl:px-3 ${
              pathname === '/'
                ? `${navLens.ready ? '' : 'bg-[#F8EFF6]'} font-bold text-[#8A3D7D]`
                : 'hover:text-[#8A3D7D]'
            }`}
          >
            Inicio
          </Link>

          {/* Dropdown accesible de Especialidades */}
          <div ref={dropdownRef} className="relative z-20">
            <button
              type="button"
              onClick={() => setSpecialtiesOpen((prev) => !prev)}
              aria-expanded={specialtiesOpen}
              aria-controls="desktop-specialties-menu"
              data-nav-open={specialtiesOpen ? 'true' : undefined}
              data-nav-active={isSpecialtyActive ? 'true' : undefined}
              onMouseEnter={(e) => moveNavLensTo(e.currentTarget)}
              onFocus={(e) => moveNavLensTo(e.currentTarget)}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 transition-colors xl:px-3 ${
                isSpecialtyActive || specialtiesOpen
                  ? `${navLens.ready ? '' : 'bg-[#F8EFF6]'} font-bold text-[#8A3D7D]`
                  : 'hover:text-[#8A3D7D]'
              }`}
            >
              <span>Especialidades</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${specialtiesOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {specialtiesOpen && (
              <div
                id="desktop-specialties-menu"
                onMouseEnter={syncActiveNavLens}
                className="cado-flow-enter cado-liquid-dropdown absolute left-0 top-full z-50 mt-3 w-80 rounded-3xl p-2.5"
              >
                <p className="px-3.5 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#8A3D7D]">
                  Áreas clínicas CADO
                </p>
                <div className="space-y-1">
                  {specialtyLinks.map((item) => {
                    const active = pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        href={item.path}
                        onClick={() => setSpecialtiesOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={`block rounded-2xl px-3.5 py-2.5 transition-colors ${
                          active
                            ? 'bg-[#F8EFF6] text-[#8A3D7D]'
                            : 'text-[#513D49] hover:bg-[#F6F8F8]'
                        }`}
                      >
                        <span className="block text-xs font-bold">{item.label}</span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-[#5C4E57]">{item.detail}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {primaryLinks.slice(1).map((item) => {
            const active = pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path + '/'));
            return (
              <Link
                key={item.path}
                href={item.path}
                aria-current={pathname === item.path ? 'page' : undefined}
                data-nav-active={active ? 'true' : undefined}
                onMouseEnter={(e) => moveNavLensTo(e.currentTarget)}
                onFocus={(e) => moveNavLensTo(e.currentTarget)}
                className={`relative z-10 whitespace-nowrap rounded-full px-2.5 py-2 transition-colors xl:px-3 ${
                  active
                    ? `${navLens.ready ? '' : 'bg-[#F8EFF6]'} font-bold text-[#8A3D7D]`
                    : 'hover:text-[#8A3D7D]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={TES_URL}
            onClick={() => setOpen(false)}
            className="btn-cado-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-center text-xs font-semibold sm:px-5"
          >
            <HeartHandshake className="hidden h-3.5 w-3.5 sm:inline" aria-hidden="true" />
            <span>¿Temor al dentista?</span>
          </Link>
          <button
            ref={menuButton}
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E2E7E7] text-[#513D49] transition hover:border-[#A14B92] hover:bg-[#F8EFF6] lg:hidden"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={open}
            aria-controls={open ? 'mobile-navigation' : undefined}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Navegación móvil */}
      {open && (
        <nav
          id="mobile-navigation"
          aria-label="Navegación móvil"
          className="cado-flow-enter max-h-[72dvh] overflow-y-auto border-t border-[#E2E7E7] bg-white px-5 py-4 lg:hidden"
        >
          <div className="grid gap-1">
            {primaryLinks.map((item) => {
              const active = pathname === item.path;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => setOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-2xl px-4 py-3 text-sm font-medium transition-colors ${
                    active ? 'bg-[#F8EFF6] font-bold text-[#8A3D7D]' : 'text-[#513D49] hover:bg-[#F6F8F8]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-2 border-t border-[#E2E7E7] pt-3">
              <p className="px-4 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#8A3D7D]">
                Especialidades clínicas
              </p>
              <div className="mt-1 grid gap-1">
                {specialtyLinks.map((item) => (
                  <Link
                    key={item.path}
                    href={item.path}
                    onClick={() => setOpen(false)}
                    aria-current={pathname === item.path ? 'page' : undefined}
                    className={`block rounded-2xl px-4 py-2.5 text-sm transition-colors ${
                      pathname === item.path
                        ? 'bg-[#F8EFF6] font-bold text-[#8A3D7D]'
                        : 'font-medium text-[#513D49] hover:bg-[#F6F8F8]'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </nav>
      )}
      <ScrollProgressBar />
    </header>
  );
};
