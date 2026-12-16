"use client";

import type { TesPreferences } from '@/lib/tes-preferences';
import { useLiveUpdates } from '@/hooks/useLiveUpdates';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
const authClient = () => import("@/lib/supabase").then((module) => module.supabase);

export interface ComfortProfile {
  tes?: TesPreferences;
  anxietyLevel: "tranquilo" | "nervioso" | "fobia" | "no_responde";
  soundPreference: "musica_suave" | "silencio" | "explicacion_paso_a_paso";
  jawBreaks: boolean;
  companionAllowed: boolean;
  handSignalPledge: boolean;
  notes?: string;
  explanationStepByStep?: boolean;
}

export interface QuestionnaireSubmission {
  id: string;
  reason: string;
  feeling: string;
  previousExperience: string;
  painSensitivity: string;
  communicationPreference: string;
  consent: boolean;
  createdAt: string;
  syncedToSupabase?: boolean;
}

export interface Appointment {
  syncStatus?: string;
  id: string;
  patientName: string;
  email: string;
  phone: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  comfortProfile: ComfortProfile;
  questionnaire?: QuestionnaireSubmission;
  meetLink: string;
  status:
    | "Programada"
    | "Realizada"
    | "No asistió"
    | "Cancelada"
    | "Derivada a Dentalink";
  derivationStatus?:
    "Sin derivación" | "Pendiente presencial" | "Derivada a Dentalink";
  dentalinkAudit?: {
    derivedAt: string;
    notes?: string;
  };
  createdAt: string;
  syncedToSupabase?: boolean;
}

export interface DoctorUser {
  id: string;
  email: string;
  nombre: string;
  auth_user_id?: string;
  rol?: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: "Miedo Dental" | "Cuidados" | "Bruxismo" | "Urgencias";
  author: string;
  readTime: string;
  date: string;
  published: boolean;
  coverImage?: string;
  coverAlt?: string;
}

export interface SupabaseStatus {
  connected: boolean;
  tablesReady: boolean;
  latencyMs: number;
  message: string;
}

export interface CadoContextType {
  // Supabase Status
  supabaseStatus: SupabaseStatus;
  refreshSupabaseData: () => Promise<void>;
  refreshAvailability: () => Promise<void>;

  // Appointments
  appointments: Appointment[];
  appointmentsError: string;
  appointmentsLoading: boolean;
  addAppointment: (
    app: Omit<Appointment, "id" | "createdAt" | "status"> & {
      id?: string;
      createdAt?: string;
      skipSupabaseSync?: boolean;
    },
  ) => Appointment;
  updateAppointmentStatus: (
    id: string,
    status: Appointment["status"],
    notes?: string,
  ) => Promise<boolean>;
  updateDerivationStatus: (
    id: string,
    status: NonNullable<Appointment["derivationStatus"]>,
  ) => Promise<boolean>;
  cancelAppointment: (id: string) => void;
  rescheduleAppointment: (
    id: string,
    newDate: string,
    newTime: string,
  ) => Promise<boolean>;

  // Questionnaire & Comfort Profile
  activeComfortProfile: ComfortProfile;
  setActiveComfortProfile: React.Dispatch<React.SetStateAction<ComfortProfile>>;
  saveComfortPreferences: (profile: ComfortProfile) => Promise<void>;
  activeQuestionnaire: QuestionnaireSubmission | null;
  submitQuestionnaire: (
    data: Omit<QuestionnaireSubmission, "id" | "createdAt">,
  ) => Promise<QuestionnaireSubmission>;
  questionnaires: QuestionnaireSubmission[];
  patientDraftInfo: { name: string; email: string; phone: string };
  setPatientDraftInfo: React.Dispatch<
    React.SetStateAction<{ name: string; email: string; phone: string }>
  >;

  // Doctor Availability & Blocked Days
  availableSlots: string[];
  toggleSlotAvailability: (
    slot: string,
    options?: { skipRefresh?: boolean },
  ) => Promise<boolean>;
  blockedDates: string[];
  addBlockedDate: (date: string, reason?: string) => Promise<boolean>;
  removeBlockedDate: (date: string) => Promise<boolean>;

  // Blog Posts
  blogPosts: BlogPost[];
  doctorBlogPosts: BlogPost[];
  addBlogPost: (post: Omit<BlogPost, "id" | "date">) => Promise<boolean>;
  updateBlogPost: (id: string, post: Partial<BlogPost>) => Promise<boolean>;
  deleteBlogPost: (id: string) => Promise<boolean>;

  // Realtime WebSockets (Sincronización en vivo automática)
  realtimeConnected: boolean;
  lastRealtimeEvent: string | null;

  // Auth for Doctor (RF-17 & RF-18 con Supabase Auth)
  isDoctorLoggedIn: boolean;
  doctorUser: DoctorUser | null;
  authMethod: "supabase" | null;
  loginDoctor: (
    email: string,
    pass: string,
    options?: { background?: boolean },
  ) => Promise<{ ok: boolean; error?: string; locked?: boolean }>;
  logoutDoctor: () => Promise<void>;
}

const CadoContext = createContext<CadoContextType | undefined>(undefined);
type ArticleRow = {
  id: string;
  titulo: string;
  slug: string;
  resumen: string;
  cuerpo: string;
  categoria: BlogPost["category"];
  autor_nombre: string;
  tiempo_lectura: string;
  created_at: string;
  published_at: string | null;
  publicado: boolean;
  imagen_portada?: string | null;
  imagen_alt?: string | null;
};
type AppointmentRow = {
  estado_sync: string;
  codigo: string;
  nombre_paciente: string;
  email_paciente: string;
  telefono_paciente: string;
  fecha: string;
  hora: string;
  preferencias_confort: ComfortProfile;
  estado_atencion: Appointment["status"];
  estado_derivacion: Appointment["derivationStatus"];
  meet_link: string;
  created_at: string;
  fecha_derivacion?: string;
  notas_derivacion?: string;
  cuestionarios_perfilamiento?: {
    id: string;
    motivo_consulta: string;
    nivel_temor: string;
    consentimiento_privacidad: boolean;
    created_at: string;
    respuestas_adicionales?: {
      previousExperience?: string;
      painSensitivity?: string;
      communicationPreference?: string;
    };
  };
};
const defaultComfort: ComfortProfile = {
  anxietyLevel: "no_responde",
  soundPreference: "musica_suave",
  jawBreaks: true,
  companionAllowed: false,
  handSignalPledge: false,
};
async function api(url: string, init?: RequestInit) {
  const response = await fetch(url, { cache: "no-store", ...init });
  const result = await response.json();
  if (!response.ok || !result.ok)
    throw new Error(result.error || "No se pudo completar la operación.");
  return result;
}
export function CadoProvider({
  children,
  pathname,
}: {
  children: React.ReactNode;
  pathname?: string;
}) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [appointmentsError, setAppointmentsError] = useState("");
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]);
  const [doctorBlogPosts, setDoctorBlogPosts] = useState<BlogPost[]>([]);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [questionnaires, setQuestionnaires] = useState<
    QuestionnaireSubmission[]
  >([]);
  const [activeQuestionnaire, setActiveQuestionnaire] =
    useState<QuestionnaireSubmission | null>(null);
  const [activeComfortProfile, setActiveComfortProfile] =
    useState<ComfortProfile>(defaultComfort);
  const [patientDraftInfo, setPatientDraftInfo] = useState({
    name: "",
    email: "",
    phone: "",
  });
  const [isDoctorLoggedIn, setIsDoctorLoggedIn] = useState(false);
  const [doctorUser, setDoctorUser] = useState<DoctorUser | null>(null);
  const [authMethod, setAuthMethod] = useState<"supabase" | null>(null);
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseStatus>({
    connected: false,
    tablesReady: false,
    latencyMs: 0,
    message: "Comprobando conexión…",
  });
  const [notice, setNotice] = useState<{ id: number; message: string } | null>(null);
  const [lastRealtimeEvent, setLastRealtimeEvent] = useState<string | null>(null);
  const authorized = useRef(false);
  const privateVersion = useRef(0);
  const refreshSequence = useRef(0);
  const availabilitySequence = useRef(0);
  const blogSequence = useRef(0);
  const appointmentsSequence = useRef(0);
  const activeDoctor = useRef<string | null>(null);
  const activeAuthUser = useRef<string | null>(null);
  const lastSyncedDoctor = useRef<string | null>(null);
  const availableSlotsRef = useRef<string[]>(availableSlots);
  availableSlotsRef.current = availableSlots;
  const mapArticle = (r: Partial<ArticleRow> & Record<string, unknown>, admin: boolean): BlogPost => ({
    id: String(r.id),
    title: String(r.titulo),
    slug: String(r.slug),
    excerpt: String(r.resumen ?? ""),
    content: String(r.cuerpo ?? ""),
    category: r.categoria as BlogPost["category"],
    author: String(r.autor_nombre || ""),
    readTime: String(r.tiempo_lectura || ""),
    date: String(admin ? (r.published_at || r.created_at || "") : (r.published_at || "")),
    published: Boolean(r.publicado),
    coverImage: typeof r.imagen_portada === "string" && r.imagen_portada ? r.imagen_portada : undefined,
    coverAlt: typeof r.imagen_alt === "string" && r.imagen_alt ? r.imagen_alt : undefined,
  });
  const mapAppointment = (r: AppointmentRow): Appointment => {
    const q = r.cuestionarios_perfilamiento;
    const extra = q?.respuestas_adicionales || {};
    return {
      id: r.codigo,
      patientName: r.nombre_paciente,
      email: r.email_paciente,
      phone: r.telefono_paciente,
      date: r.fecha,
      time: String(r.hora).slice(0, 5),
      comfortProfile: r.preferencias_confort || defaultComfort,
      status: r.estado_atencion,
      derivationStatus: r.estado_derivacion,
      meetLink: r.meet_link || "",
      createdAt: r.created_at,
      syncedToSupabase: true,
      syncStatus: r.estado_sync,
      dentalinkAudit: r.fecha_derivacion
        ? { derivedAt: r.fecha_derivacion, notes: r.notas_derivacion || "" }
        : undefined,
      questionnaire: q
        ? {
            id: q.id,
            reason: q.motivo_consulta,
            feeling: q.nivel_temor,
            previousExperience: extra.previousExperience || "",
            painSensitivity: extra.painSensitivity || "",
            communicationPreference: extra.communicationPreference || "",
            consent: q.consentimiento_privacidad,
            createdAt: q.created_at,
          }
        : undefined,
    };
  };
  const clearPrivate = useCallback(() => {
    privateVersion.current += 1;
    activeDoctor.current = null;
    activeAuthUser.current = null;
    lastSyncedDoctor.current = null;
    authorized.current = false;
    setAppointments([]);
    setAppointmentsError("");
    setAppointmentsLoading(false);
    setDoctorBlogPosts([]);
    setAvailableSlots([]);
    setBlockedDates([]);
    setQuestionnaires([]);
    setActiveQuestionnaire(null);
    setDoctorUser(null);
    setIsDoctorLoggedIn(false);
    setAuthMethod(null);
    setLastRealtimeEvent(null);
    setPatientDraftInfo({ name: "", email: "", phone: "" });
    setActiveComfortProfile(defaultComfort);
  }, []);
  const acceptDoctor = useCallback(
    (doctor: DoctorUser) => {
      if (!doctor?.id) throw new Error("Perfil profesional no disponible.");
      if (activeDoctor.current !== doctor.id) clearPrivate();
      activeDoctor.current = doctor.id;
      activeAuthUser.current = doctor.auth_user_id || null;
      authorized.current = true;
      setDoctorUser(doctor);
      setIsDoctorLoggedIn(true);
      setAuthMethod("supabase");
    },
    [clearPrivate],
  );
  const refreshAvailability = useCallback(async () => {
    const version = privateVersion.current;
    const request = ++availabilitySequence.current;
    const current = () => version === privateVersion.current && request === availabilitySequence.current;
    const started = performance.now();
    const latency = () => Math.max(1, Math.round(performance.now() - started));
    try {
      const result = await api(authorized.current ? "/api/bloques?admin=1" : "/api/bloques");
      if (!current()) return;
      setAvailableSlots(result.slots.map((slot: { slotKey: string }) => slot.slotKey));
      if (authorized.current) setBlockedDates(result.blockedDates || []);
      setSupabaseStatus({ connected: true, tablesReady: true, latencyMs: latency(), message: "Disponibilidad consultada." });
    } catch {
      if (!current()) return;
      setAvailableSlots([]);
      setSupabaseStatus({ connected: false, tablesReady: false, latencyMs: latency(), message: "No se pudo consultar la agenda." });
    }
  }, []);
  const refreshBlog = useCallback(async () => {
    const version = privateVersion.current;
    const request = ++blogSequence.current;
    const isAuth = authorized.current;
    const current = () => version === privateVersion.current && request === blogSequence.current;
    const tasks: Promise<void>[] = [
      api("/api/blog")
        .then((result) => {
          if (!current()) return;
          setBlogPosts((result.data || []).map((r: Record<string, unknown>) => mapArticle(r, false)));
        })
        .catch(() => {}),
    ];
    if (isAuth) {
      tasks.push(
        api("/api/blog?admin=1")
          .then((result) => {
            if (!current() || !authorized.current) return;
            setDoctorBlogPosts((result.data || []).map((r: ArticleRow) => mapArticle(r, true)));
          })
          .catch(() => {}),
      );
    }
    await Promise.all(tasks);
  }, []);
  const refreshAppointments = useCallback(async (silent = false) => {
    if (!authorized.current) return;
    const version = privateVersion.current;
    const request = ++appointmentsSequence.current;
    const current = () => version === privateVersion.current && request === appointmentsSequence.current && authorized.current;
    if (!silent) setAppointmentsLoading(true);
    try {
      const result = await api("/api/orientaciones");
      if (!current()) return;
      const mapped = ((result.data || []) as AppointmentRow[]).map(mapAppointment);
      setAppointments(mapped);
      setAppointmentsError("");
      setQuestionnaires(mapped.flatMap((a) => (a.questionnaire ? [a.questionnaire] : [])));
    } catch {
      if (!current()) return;
      setAppointmentsError("No se pudieron cargar las orientaciones.");
    } finally {
      if (!silent && current()) setAppointmentsLoading(false);
    }
  }, []);
  const refreshSupabaseData = useCallback(async (options?: { silent?: boolean }) => {
    const version = privateVersion.current;
    const request = ++refreshSequence.current;
    const isAuth = authorized.current;
    const silent = options?.silent === true;
    const current = () => version === privateVersion.current && request === refreshSequence.current;
    if (isAuth && !silent) setAppointmentsLoading(true);
    const availabilityTask = refreshAvailability();
    const blogTask = api("/api/blog").then((result) => {
      if (!current()) return;
      setBlogPosts((result.data || []).map((r: Record<string, unknown>) => mapArticle(r, false)));
    }).catch(() => {}); // Keep the last published list during a blog outage.
    try {
      const privateTask = isAuth
        ? Promise.all([
            fetch("/api/auth/session", { cache: "no-store" }).catch(() => null),
            api("/api/orientaciones").then(
              (r) => ({ ok: true as const, data: r.data }),
              () => ({ ok: false as const, data: null }),
            ),
            api("/api/blog?admin=1").then(
              (r) => r.data as ArticleRow[],
              () => null,
            ),
          ])
        : null;
      if (!privateTask || !authorized.current) {
        setAppointments([]);
        return;
      }
      const [session, orientacionesResult, posts] = await privateTask;
      if (!current()) return;
      if (session && (session.status === 401 || session.status === 403)) {
        clearPrivate();
        return;
      }
      if (!session || !session.ok) {
        setAppointmentsError("Sin conexión con el servidor. Tus borradores locales siguen protegidos.");
        setSupabaseStatus((s) => ({
          ...s,
          connected: false,
          message: "Sin conexión temporal con el servidor. Reintentando…",
        }));
        return;
      }
      const profile = (await session.json()).doctor as DoctorUser;
      if (!current()) return;
      if (profile.id !== activeDoctor.current) {
        clearPrivate();
        return;
      }
      setDoctorUser(profile);
      lastSyncedDoctor.current = profile.id;
      if (!orientacionesResult.ok) {
        setAppointmentsError("No se pudieron cargar las orientaciones.");
        setSupabaseStatus((s) => ({
          ...s,
          message: "No se pudieron cargar las orientaciones.",
        }));
        return;
      }
      const rows = orientacionesResult.data;
      if (!current() || !authorized.current) return;
      const mappedAppointments = ((rows || []) as AppointmentRow[]).map(mapAppointment);
      setAppointments(mappedAppointments);
      setAppointmentsError("");
      setQuestionnaires(
        mappedAppointments.flatMap((a) =>
          a.questionnaire ? [a.questionnaire] : [],
        ),
      );
      // Drafts are visible only to the verified professional.
      if (current() && authorized.current && posts)
        setDoctorBlogPosts(posts.map((r: ArticleRow) => mapArticle(r, true)));
    } catch {
      if (current() && authorized.current) setAppointmentsError("No se pudieron cargar las orientaciones.");
    } finally {
      if (current() && !silent) setAppointmentsLoading(false);
      await Promise.all([availabilityTask, blogTask]);
    }
  }, [clearPrivate, refreshAvailability]);
  const currentPath =
    pathname ?? (typeof window !== "undefined" ? window.location.pathname : "");
  const isBookingPath = currentPath.startsWith("/agendar");
  const needsPublicRealtime =
    currentPath.startsWith("/admin") ||
    isBookingPath ||
    currentPath === "";
  const publicRealtime = useLiveUpdates(
    {
      resources: isBookingPath ? ['availability'] : ['availability', 'blog'],
      pollMs: 15_000,
      enabled: needsPublicRealtime,
      skipInitialConnect: isBookingPath,
    },
    async (resource, reason) => {
      if (reason === 'change') setLastRealtimeEvent(new Date().toISOString());
      if (resource === 'availability' || reason === 'poll' || isBookingPath) await refreshAvailability();
      else if (resource === 'blog') await refreshBlog();
      // Al conectarse el canal público (o volver a la pestaña con sesión activa, donde privateRealtime
      // ya recarga el panel completo) solo se recarga lo que este canal vigila.
      else if (reason === 'connected' || authorized.current) {
        await Promise.all([refreshAvailability(), refreshBlog()]);
      } else {
        await refreshSupabaseData({ silent: true });
      }
    },
  );
  const privateRealtime = useLiveUpdates({
    scope: 'doctor', doctorId: doctorUser?.id, authUserId: doctorUser?.auth_user_id,
    resources: ['appointments', 'availability', 'blog', 'profile'], enabled: isDoctorLoggedIn,
  }, async (resource, reason) => {
    if (reason === 'change') setLastRealtimeEvent(new Date().toISOString());
    if (resource === 'availability') await refreshAvailability();
    else if (resource === 'blog') await refreshBlog();
    else if (resource === 'appointments') await refreshAppointments(true);
    else if (resource === 'profile') return;
    // La carga inicial del panel ya trajo todo: al unirse al canal basta revisar
    // las citas por si llegó una reserva entre la carga y la suscripción.
    else if (reason === 'connected') await refreshAppointments(true);
    else await refreshSupabaseData({ silent: true });
  });
  const realtimeConnected = publicRealtime && (!isDoctorLoggedIn || privateRealtime);
  useEffect(() => {
    for (const key of [
      "cado_demo_appointments_v3",
      "cado_demo_questionnaires_v3",
      "cado_demo_comfort_v3",
      "cado_demo_slots_v3",
      "cado_demo_blocked_dates_v3",
      "cado_demo_blog_posts_v3",
      "cado_auth_lockout",
    ]) {
      try {
        localStorage.removeItem(key);
      } catch {}
    }
    try {
      sessionStorage.removeItem("cado_demo_session_v2");
    } catch {}
    let active = true;
    const path =
      pathname ?? (typeof window !== "undefined" ? window.location.pathname : "");
    if (path === "/admin/login") {
      return () => {
        active = false;
      };
    }
    if (path.startsWith("/admin")) {
      if (authorized.current && activeDoctor.current && lastSyncedDoctor.current === activeDoctor.current) {
        return () => {
          active = false;
        };
      }
      void api("/api/auth/session")
        .then((r) => {
          if (active) acceptDoctor(r.doctor);
        })
        .catch(() => {})
        .finally(() => {
          if (active) void refreshSupabaseData();
        });
    } else if (path.startsWith("/agendar")) {
      void refreshAvailability();
    } else {
      void refreshSupabaseData({ silent: true });
    }
    return () => {
      active = false;
    };
  }, [pathname, refreshSupabaseData, acceptDoctor]);
  const logoutDoctor = useCallback(async () => {
    clearPrivate();
    await Promise.allSettled([
      fetch("/api/auth/session", { method: "DELETE" }),
      authClient().then((client) => client.auth.signOut()),
    ]);
    if (window.location.pathname.startsWith("/admin"))
      window.location.assign("/admin/login");
  }, [clearPrivate]);
  useEffect(() => {
    if (!isDoctorLoggedIn) return;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    void authClient().then((client) => {
      if (cancelled) return;
      const { data } = client.auth.onAuthStateChange((event, session) => {
      if (
        event === "SIGNED_OUT" ||
        (authorized.current &&
          session?.user.id &&
          activeAuthUser.current &&
          session.user.id !== activeAuthUser.current)
      ) {
        clearPrivate();
        void fetch("/api/auth/session", { method: "DELETE" });
      }
    });
      unsubscribe = () => data.subscription.unsubscribe();
    });
    return () => { cancelled = true; unsubscribe?.(); };
  }, [clearPrivate, isDoctorLoggedIn]);
  useEffect(() => {
    if (!isDoctorLoggedIn) return;
    let timer: ReturnType<typeof setTimeout>;
    let lastRenewal = Date.now();
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(
        () => {
          void logoutDoctor();
        },
        30 * 60 * 1000,
      );
      if (Date.now() - lastRenewal > 60_000) {
        if (typeof navigator !== "undefined" && !navigator.onLine) return;
        lastRenewal = Date.now();
        void authClient()
          .then((client) => client.auth.getSession())
          .then(async ({ data }) => {
            if (!data.session) return logoutDoctor();
            const result = await fetch("/api/auth/session", {
              method: "POST",
              headers: { Authorization: "Bearer " + data.session.access_token },
            });
            if (result.status === 401 || result.status === 403) {
              await logoutDoctor();
            }
          })
          .catch(() => {
            // Network/offline error: keep local offline work intact until connection returns.
          });
      }
    };
    reset();
    const events = ["mousemove", "keydown", "scroll", "touchstart", "click"];
    const onOnline = () => {
      lastRenewal = 0;
      reset();
    };
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    window.addEventListener("online", onOnline);
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
      window.removeEventListener("online", onOnline);
    };
  }, [isDoctorLoggedIn, logoutDoctor]);
  const loginDoctor: CadoContextType["loginDoctor"] = async (email, pass, options) => {
    clearPrivate();
    try {
      const [result, client] = await Promise.all([
        api("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim().toLowerCase(), password: pass }),
        }),
        authClient(),
      ]);
      const stored = await client.auth.setSession(result.session);
      if (stored.error) throw Error("No se pudo guardar la sesión de acceso.");
      acceptDoctor(result.doctor);
      if (options?.background) {
        // El formulario de acceso no espera los datos del panel: entra de inmediato
        // y el panel muestra "cargando" mientras llegan. La API de login ya verificó
        // al profesional, así que /admin no repite la verificación ni la carga.
        lastSyncedDoctor.current = result.doctor.id;
        void refreshSupabaseData();
      } else {
        await refreshSupabaseData();
      }
      return { ok: true };
    } catch (error) {
      await Promise.allSettled([
        fetch("/api/auth/session", { method: "DELETE" }),
        authClient().then((client) => client.auth.signOut()),
      ]);
      return {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "No se pudo verificar el acceso.",
      };
    }
  };
  const submitQuestionnaire: CadoContextType["submitQuestionnaire"] = async (
    data,
  ) => {
    const r = await api("/api/cuestionario", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const submission = {
      ...data,
      id: r.data.id,
      createdAt: r.data.created_at,
      syncedToSupabase: true,
    };
    setActiveQuestionnaire(submission);
    return submission;
  };
  const saveComfortPreferences = async (profile: ComfortProfile) => {
    setActiveComfortProfile(profile);
  };
  const addAppointment: CadoContextType["addAppointment"] = useCallback((data) => {
    // Only adopt a confirmed server response; there is no local booking fallback.
    if (!data.id || !data.skipSupabaseSync)
      throw new Error("La reserva debe confirmarse en el servidor.");
    const app: Appointment = {
      ...data,
      id: data.id,
      createdAt: data.createdAt || new Date().toISOString(),
      status: "Programada",
      syncedToSupabase: true,
    };
    setActiveQuestionnaire(null);
    setPatientDraftInfo({ name: "", email: "", phone: "" });
    setActiveComfortProfile(defaultComfort);
    // A public booking can belong to a different doctor. Only the private API
    // may populate the professional appointment collection.
    if (authorized.current) void refreshSupabaseData();
    else void refreshAvailability();
    return app;
  }, [refreshSupabaseData, refreshAvailability]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);
  const mutate = async (
    operation: () => Promise<void>,
    refresh: () => Promise<void> = () => refreshSupabaseData({ silent: true }),
  ): Promise<boolean> => {
    const version = privateVersion.current;
    try {
      await operation();
      if (version !== privateVersion.current) return false;
      await refresh();
      return true;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No se pudo guardar el cambio.";
      setSupabaseStatus((s) => ({ ...s, message }));
      setNotice({ id: Date.now(), message });
      return false;
    }
  };
  const applyAppointmentPatch = (id: string, patch: Partial<Appointment>) => {
    setAppointments((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };
  const updateAppointmentStatus: CadoContextType["updateAppointmentStatus"] = (
    id,
    status,
  ) =>
    mutate(async () => {
      const result = await api("/api/orientaciones", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigo: id,
          action: "estado",
          nuevoEstado: status,
        }),
      });
      const row = result.data as Partial<AppointmentRow> | undefined;
      applyAppointmentPatch(id, {
        status: (row?.estado_atencion ?? status) as Appointment["status"],
        syncStatus: row?.estado_sync,
      });
    }, () => refreshAppointments(true));
  const updateDerivationStatus: CadoContextType["updateDerivationStatus"] = (
    id,
    status,
  ) =>
    mutate(async () => {
      const result = await api("/api/orientaciones", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigo: id,
          action: "derivacion",
          nuevoEstado: status,
        }),
      });
      const row = result.data as Partial<AppointmentRow> | undefined;
      applyAppointmentPatch(id, {
        derivationStatus: row?.estado_derivacion ?? status,
        dentalinkAudit: row?.fecha_derivacion
          ? { derivedAt: row.fecha_derivacion, notes: row.notas_derivacion || "" }
          : undefined,
      });
    }, () => refreshAppointments(true));
  const cancelAppointment = (id: string) =>
    updateAppointmentStatus(id, "Cancelada");
  const rescheduleAppointment: CadoContextType["rescheduleAppointment"] = (
    id,
    date,
    time,
  ) =>
    mutate(async () => {
      const result = await api("/api/orientaciones", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigo: id,
          action: "reprogramar",
          nuevaFecha: date,
          nuevaHora: time,
        }),
      });
      const row = result.data as Partial<AppointmentRow> | undefined;
      applyAppointmentPatch(id, {
        date: row?.fecha ?? date,
        time: row?.hora ? String(row.hora).slice(0, 5) : time,
        syncStatus: row?.estado_sync,
      });
    }, async () => {
      await Promise.all([refreshAppointments(true), refreshAvailability()]);
    });
  const toggleSlotAvailability: CadoContextType["toggleSlotAvailability"] = (slot, options) =>
    mutate(async () => {
      const [fecha, horaInicio] = slot.split("|");
      const wasAvailable = availableSlotsRef.current.includes(slot);
      await api("/api/bloques", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fecha,
          horaInicio,
          estado: wasAvailable ? "Bloqueado" : "Disponible",
        }),
      });
      const nextSlots = wasAvailable
        ? availableSlotsRef.current.filter((item) => item !== slot)
        : [...availableSlotsRef.current, slot].sort();
      availableSlotsRef.current = nextSlots;
      setAvailableSlots(nextSlots);
    }, options?.skipRefresh ? async () => {} : refreshAvailability);
  const addBlockedDate = (date: string) =>
    mutate(async () => {
      await api("/api/bloques", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fecha: date, bloqueada: true }),
      });
    }, refreshAvailability);
  const removeBlockedDate = (date: string) =>
    mutate(async () => {
      await api("/api/bloques", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fecha: date, bloqueada: false }),
      });
    }, refreshAvailability);
  const addBlogPost: CadoContextType["addBlogPost"] = (post) =>
    mutate(async () => {
      const result = await api("/api/blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titulo: post.title,
          categoria: post.category,
          resumen: post.excerpt,
          cuerpo: post.content,
          publicado: post.published,
          slug: post.slug,
          imagen_portada: post.coverImage ?? null,
          imagen_alt: post.coverAlt ?? null,
        }),
      });
      if (result.data) {
        const created = mapArticle(result.data as ArticleRow, true);
        setDoctorBlogPosts((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
      }
    }, refreshBlog);
  const updateBlogPost: CadoContextType["updateBlogPost"] = (id, partial) =>
    mutate(async () => {
      const post = { ...doctorBlogPosts.find((p) => p.id === id), ...partial };
      const result = await api("/api/blog", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          titulo: post.title,
          slug: post.slug,
          resumen: post.excerpt,
          cuerpo: post.content,
          categoria: post.category,
          publicado: post.published,
          imagen_portada: post.coverImage ?? null,
          imagen_alt: post.coverAlt ?? null,
        }),
      });
      if (result.data) {
        const updated = mapArticle(result.data as ArticleRow, true);
        setDoctorBlogPosts((prev) => prev.map((item) => (item.id === id ? updated : item)));
      }
    }, refreshBlog);
  const deleteBlogPost = (id: string) =>
    mutate(async () => {
      await api("/api/blog", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      setDoctorBlogPosts((prev) => prev.filter((item) => item.id !== id));
    }, refreshBlog);
  return (
    <CadoContext.Provider
      value={{
        supabaseStatus,
        refreshSupabaseData,
        refreshAvailability,
        appointments,
        appointmentsError,
        appointmentsLoading,
        addAppointment,
        updateAppointmentStatus,
        updateDerivationStatus,
        cancelAppointment,
        rescheduleAppointment,
        activeComfortProfile,
        setActiveComfortProfile,
        saveComfortPreferences,
        activeQuestionnaire,
        submitQuestionnaire,
        questionnaires,
        patientDraftInfo,
        setPatientDraftInfo,
        availableSlots,
        toggleSlotAvailability,
        blockedDates,
        addBlockedDate,
        removeBlockedDate,
        blogPosts,
        doctorBlogPosts,
        addBlogPost,
        updateBlogPost,
        deleteBlogPost,
        realtimeConnected,
        lastRealtimeEvent,
        isDoctorLoggedIn,
        doctorUser,
        authMethod,
        loginDoctor,
        logoutDoctor,
      }}
    >
      {children}
      {notice && (
        <aside
          role="alert"
          aria-live="assertive"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-3 rounded-2xl border border-red-200 bg-white px-4 py-3.5 text-xs text-red-900 shadow-[0_16px_40px_rgba(81,61,73,0.18)]"
        >
          <span className="mt-0.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-red-600" aria-hidden="true" />
          <p className="flex-1 leading-relaxed font-medium">{notice.message}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Cerrar aviso"
            className="rounded-lg px-1.5 py-0.5 font-semibold text-red-700 hover:bg-red-50"
          >
            ✕
          </button>
        </aside>
      )}
    </CadoContext.Provider>
  );
}
export function useCado() {
  const context = useContext(CadoContext);
  if (!context) throw new Error("CadoProvider requerido");
  return context;
}
