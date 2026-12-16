"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Eye, EyeOff, LockKeyhole, RefreshCw, ShieldCheck } from "lucide-react";
import { useCado } from "@/context/CadoContext";
import { BrandRhythmPills } from "@/components/BrandPills";

export function DoctorLoginForm() {
  const { loginDoctor } = useCado();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setError("");
    const trimmedEmail = email.trim();
    const nextErrors: { email?: string; password?: string } = {};
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "Ingresa un correo clínico válido (por ejemplo nombre@cado.cl).";
    }
    if (!password) {
      nextErrors.password = "Ingresa tu contraseña para continuar.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});
    setPending(true);
    try {
      // Entra al panel apenas se valida el acceso; los datos se cargan ya dentro del panel.
      const result = await loginDoctor(trimmedEmail, password, { background: true });
      if (result.ok) {
        router.replace("/admin");
      } else setError(result.error || "No se pudo iniciar sesión.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="cado-paper-canvas relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 text-[#513D49] sm:px-6 sm:py-14">
      <div
        className="cado-aura pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#A14B92]/12 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="cado-aura pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#B3BFBF]/25 blur-3xl"
        style={{ animationDelay: "-4s" }}
        aria-hidden="true"
      />

      <div className="cado-flow-enter relative grid w-full max-w-5xl overflow-hidden rounded-[2.5rem] border border-[#E2E7E7] bg-white shadow-[0_28px_80px_-24px_rgba(81,61,73,0.22)] lg:grid-cols-[0.96fr_1.04fr]">
        {/* Panel Editorial Morado CADO (20% Morado + silueta dental monumental) */}
        <div className="cado-purple-band relative flex flex-col justify-between overflow-hidden p-7 text-white sm:p-12">
          <div
            className="cado-aura pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/15 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative space-y-5 sm:space-y-6">
            <Image
              src="/brand/cado-logo-white.png"
              alt="CADO Odontología"
              width={708}
              height={200}
              className="h-12 w-auto object-contain"
              priority
            />
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-semibold text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              Portal Clínico Privado
            </span>
            <h1 className="font-title text-3xl font-semibold leading-[1.1] text-white sm:text-5xl text-balance">
              Gestión cercana, ética y{' '}
              <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#F8EFF6]">
                personalizada
              </em>
            </h1>
            <p className="max-w-sm text-sm leading-7 text-white/90">
              Espacio de trabajo del <strong className="text-white">equipo clínico de CADO</strong>{" "}
              para revisar el cuestionario previo y las preferencias de confort
              de cada paciente antes de la orientación virtual.
            </p>
            <BrandRhythmPills orientation="horizontal" className="pt-1" />
          </div>

          <div className="relative mt-8 space-y-3 sm:mt-12">
            <p className="font-script text-xl text-[#F8EFF6]">Más que dientes, cuidamos personas.</p>
            <div className="rounded-2xl border border-white/20 bg-white/12 p-4 text-xs leading-relaxed text-white/95 backdrop-blur-sm">
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-200"
                  aria-hidden="true"
                />
                <span>
                  Acceso exclusivo para profesionales autorizados. Cierra tu
                  sesión al terminar, especialmente si utilizas un equipo
                  compartido.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Panel de Acceso (60% Blanco limpio) */}
        <div className="flex flex-col justify-center bg-white p-7 sm:p-12">
          <Link
            href="/"
            className="cado-link-sweep mb-7 self-start text-xs sm:mb-9"
          >
            ← Volver al sitio público
          </Link>

          <span className="section-eyebrow">Acceso del Profesional</span>
          <h2 className="mt-3 font-title text-3xl font-semibold text-[#513D49] sm:text-4xl">
            Ingresar a la Intranet
          </h2>
          <p className="mt-2 text-xs leading-6 text-[#5C4E57] sm:text-sm">
            Ingresa tus credenciales profesionales para gestionar orientaciones
            y contenidos.
          </p>

          <form noValidate aria-busy={pending} onSubmit={submit} className="mt-8 space-y-5">
            <label className="block text-xs font-semibold text-[#513D49]">
              Usuario / Correo clínico
              <input
                name="email"
                type="email"
                autoComplete="username"
                aria-invalid={Boolean(fieldErrors.email) || undefined}
                value={email}
                onChange={(e) => { setEmail(e.target.value); setFieldErrors((prev) => ({ ...prev, email: undefined })); }}
                className={`mt-1.5 w-full rounded-2xl border bg-[#F6F8F8]/50 px-4 py-3 text-sm text-[#513D49] outline-none transition focus:border-[#A14B92] focus:bg-white ${fieldErrors.email ? "border-[#9F2135]" : "border-[#C6CFD0]"}`}
              />
              {fieldErrors.email && (
                <span role="alert" className="mt-1.5 block text-xs font-medium text-[#9F2135]">
                  {fieldErrors.email}
                </span>
              )}
            </label>

            <div className="text-xs font-semibold text-[#513D49]">
              <label htmlFor="doctor-password">Contraseña</label>
              <div className="relative mt-1.5">
                <input
                  id="doctor-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  aria-invalid={Boolean(fieldErrors.password) || undefined}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setFieldErrors((prev) => ({ ...prev, password: undefined })); }}
                  className={`w-full rounded-2xl border bg-[#F6F8F8]/50 px-4 py-3 pr-11 text-sm text-[#513D49] outline-none transition focus:border-[#A14B92] focus:bg-white ${fieldErrors.password ? "border-[#9F2135]" : "border-[#C6CFD0]"}`}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-controls="doctor-password"
                  aria-pressed={showPassword}
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  className="absolute inset-y-0 right-1 flex w-11 items-center justify-center rounded-xl text-[#766C75] hover:text-[#513D49] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A14B92]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <span role="alert" className="mt-1.5 block text-xs font-medium text-[#9F2135]">
                  {fieldErrors.password}
                </span>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-[#9F2135]/25 bg-[#FFF0F1] p-3.5 text-xs font-medium text-[#9F2135]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={pending}
              className="btn-cado-primary material-button flex w-full items-center justify-center gap-2 text-sm font-semibold active:scale-[0.98] disabled:opacity-60"
            >
              {pending ? (
                <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <LockKeyhole className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {pending
                  ? "Verificando credenciales…"
                  : "Entrar al panel de gestión"}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
