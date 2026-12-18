'use client';
import dynamic from "next/dynamic";
import { articlePlainText } from "@/lib/article-content";
import { standardSlotsForDate, standardWeekSlots, saveSlotBatch } from "@/lib/agenda-batch";
import {
  futureChileBookableSlot,
  slotsOverlap,
  validSlotTime,
} from "@/lib/booking-validation";
import { articleVersion, clearSyncedArticle, clearSyncedDerivation, readDoctorOffline, saveDoctorOffline, type DerivationStatus, type OfflineArticle, type OfflineChanges } from "@/lib/doctor-offline";
import {
  clearAutosaveDraft,
  formatAutosaveTime,
  readAutosaveDraft,
  writeAutosaveDraft,
  type BlogAutosaveDraft,
} from "@/lib/admin-autosave";
import { syncOfflineArticle, syncOfflineDerivation } from "@/lib/doctor-offline-sync";
import { DoctorLoginForm } from "@/components/admin/DoctorLoginForm";
import { AppointmentDetailModal } from "@/components/admin/AppointmentDetailModal";
import { ArticlePreviewModal, DeleteArticleModal } from "@/components/admin/ArticleModals";
import { DerivacionesSection } from "@/components/admin/DerivacionesSection";
import { IntegracionesSection } from "@/components/admin/IntegracionesSection";
import { ConfirmDialog, type ConfirmDialogState } from "@/components/ConfirmDialog";
import type { AdminTourSection } from "@/components/admin/AdminTour";
const SectionLoadingSkeleton = () => (
  <div role="status" aria-label="Cargando módulo" className="space-y-4 rounded-3xl border border-[#E2E7E7] bg-white p-6 sm:p-8">
    <div className="h-5 w-44 animate-pulse rounded-full bg-[#F8EFF6]" />
    <div className="h-8 w-72 animate-pulse rounded-xl bg-[#F6F8F8]" />
    <div className="grid gap-4 pt-2 sm:grid-cols-2">
      <div className="h-40 animate-pulse rounded-2xl bg-[#F6F8F8]" />
      <div className="h-40 animate-pulse rounded-2xl bg-[#F6F8F8]" />
    </div>
  </div>
);

const GuideLibrary = dynamic(
  () => import("@/components/GuideLibrary").then((m) => m.GuideLibrary),
  { ssr: false, loading: SectionLoadingSkeleton },
);
const AdminTour = dynamic(() => import("@/components/admin/AdminTour"), {
  ssr: false,
  loading: () => null,
});
const TestimonialManager = dynamic(() => import("@/components/TestimonialManager"), {
  loading: SectionLoadingSkeleton,
});
const FaqManager = dynamic(() => import("@/components/admin/FaqManager"), {
  loading: SectionLoadingSkeleton,
});
const RichTextEditor = dynamic(() => import("@/components/RichTextEditor"), {
  ssr: false,
  loading: () => <div className="h-48 animate-pulse rounded-2xl border border-[#E2E7E7] bg-white" />,
});
import { ACCEPTED_IMAGE_MIME, formatBytes, MAX_BLOG_IMAGE_BYTES } from "@/lib/blog-images";
import { prepareImageForUpload } from "@/lib/client-image-prep";

import { useState, useEffect, useMemo, useRef, useCallback, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Archive,
  ExternalLink,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import { useCado, type Appointment, type BlogPost } from '@/context/CadoContext';
import { HISTORY_PAGE_SIZE, chileNow, groupByMonth, matchesAppointment, splitInbox } from '@/lib/orientation-inbox';
import { matchesSearchTerms } from '@/lib/text-search';
import { usePagedList } from '@/hooks/usePagedList';
import { ListPagerFooter, ListSearch } from '@/components/admin/ListPager';
import { useLiveUpdates } from '@/hooks/useLiveUpdates';

type Section = 'resumen' | 'orientaciones' | 'disponibilidad' | 'derivaciones' | 'contenidos' | 'faq' | 'recursos' | 'testimonios' | 'integraciones';

const navigationGroups = [
  {
    group: 'Atención diaria',
    items: [
      { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
      { id: 'orientaciones', label: 'Orientaciones', icon: Users },
      { id: 'disponibilidad', label: 'Disponibilidad', icon: CalendarDays },
      { id: 'derivaciones', label: 'Derivaciones', icon: ArrowRight },
    ],
  },
  {
    group: 'Contenidos y pacientes',
    items: [
      { id: 'contenidos', label: 'Contenidos Blog', icon: FileText },
      { id: 'faq', label: 'Preguntas Frecuentes', icon: HelpCircle },
      { id: 'recursos', label: 'Guías para pacientes', icon: FileText },
      { id: 'testimonios', label: 'Testimonios', icon: MessageCircle },
    ],
  },
  {
    group: 'Sistema',
    items: [
      { id: 'integraciones', label: 'Integraciones', icon: Video },
    ],
  },
] as const;

const sectionTitles: Record<Section, { eyebrow: string; title: string; description: string }> = {
  resumen: {
    eyebrow: 'Vista General',
    title: 'Panel Clínico',
    description: 'Resumen consolidado de orientaciones telemáticas, estado de agenda y sincronización con Supabase.',
  },
  orientaciones: {
    eyebrow: 'Atención Inicial',
    title: 'Bandeja de Orientaciones Virtuales',
    description: 'Revisa las fichas de los pacientes con sus respuestas al cuestionario sensible y pactos de confort ambiental.',
  },
  disponibilidad: {
    eyebrow: 'Agenda Virtual',
    title: 'Configuración de Horarios en Calama',
    description: 'Gestiona los bloques vespertinos de 15 minutos disponibles para teleorientación y bloquea fechas específicas.',
  },
  derivaciones: {
    eyebrow: 'Seguimiento Presencial',
    title: 'Derivaciones a Dentalink',
    description: 'Control de pacientes orientados telemáticamente que avanzan hacia su consulta presencial en Edificio Espacio Parque.',
  },
  contenidos: {
    eyebrow: 'Educación sin Miedo',
    title: 'Gestor de Contenidos del Blog',
    description: 'Redacta, edita y publica artículos con imágenes comprimidas en WebP sobre fobia dental, bruxismo y postoperatorio.',
  },
  faq: {
    eyebrow: 'Orientación Clara',
    title: 'Preguntas Frecuentes (FAQ)',
    description: 'Agrega, edita, ordena u oculta las preguntas frecuentes que los pacientes consultan en la página pública.',
  },
  recursos: { eyebrow: 'Biblioteca', title: 'Guías para pacientes', description: 'Revisa el documento completo antes de publicarlo. Puedes retirar una guía de la biblioteca pública en cualquier momento.' },
  testimonios: { eyebrow: 'Experiencias reales', title: 'Testimonios de pacientes', description: 'Agrega capturas de reseñas de Google, revisa su vista previa y publícalas en la portada.' },
  integraciones: {
    eyebrow: 'Infraestructura',
    title: 'Estado de Integraciones Backend',
    description: 'Monitoreo en tiempo real de Supabase PostgreSQL, generación de salas Google Meet y microservicios API.',
  },
};

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  onClick,
  alert = false,
}: {
  label: string;
  value: number | string;
  detail: string;
  icon: typeof CalendarDays;
  onClick?: () => void;
  alert?: boolean;
}) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold text-[#5C4E57]">{label}</span>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${alert ? 'bg-amber-100 text-amber-800' : 'bg-[#F8EFF6] text-[#A14B92] group-hover:bg-[#A14B92] group-hover:text-white'}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <strong className="mt-3 block font-title text-4xl font-semibold text-[#513D49]">
        {value}
      </strong>
      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[#5C4E57]">
        <span>{detail}</span>
        {onClick && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#A14B92] opacity-70 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`group w-full rounded-2xl border bg-white p-5 text-left shadow-xs transition-colors hover:border-[#A14B92] hover:bg-[#F8EFF6]/30 ${alert ? 'border-amber-300' : 'border-[#E2E7E7]'}`}
      >
        {inner}
      </button>
    );
  }

  return (
    <div className={`group rounded-2xl border bg-white p-5 shadow-xs ${alert ? 'border-amber-300' : 'border-[#E2E7E7]'}`}>
      {inner}
    </div>
  );
}

export default function AdminPage() {
  const { isDoctorLoggedIn, doctorUser } = useCado();
  if (!isDoctorLoggedIn || !doctorUser?.id) return <DoctorLoginForm />;
  return <DoctorDashboard key={doctorUser.id} />;
}

function DoctorDashboard() {
  const {
    supabaseStatus,
    refreshSupabaseData,
    refreshAvailability,
    appointments,
    appointmentsError,
    appointmentsLoading,
    updateAppointmentStatus,
    updateDerivationStatus,
    availableSlots,
    toggleSlotAvailability,
    blockedDates,
    addBlockedDate,
    removeBlockedDate,
    doctorBlogPosts: blogPosts,
    addBlogPost,
    updateBlogPost,
    deleteBlogPost,
    realtimeConnected,
    lastRealtimeEvent,
    isDoctorLoggedIn,
    doctorUser,
    authMethod,
    logoutDoctor,
  } = useCado();

  const currentDoctorId = useRef(doctorUser?.id);
  currentDoctorId.current = doctorUser?.id;
  const offlineKey = `cado:doctor-offline:v1:${doctorUser?.id}`;
  const [offlineChanges, setOfflineChanges] = useState(() => readDoctorOffline(offlineKey));
  const [browserOnline, setBrowserOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine);
  const [offlineMessage, setOfflineMessage] = useState('');
  const [syncingDerivation, setSyncingDerivation] = useState<string | null>(null);
  const online = browserOnline && supabaseStatus.connected;
  const clinicalUnavailable = appointments.length === 0 && Boolean(appointmentsError || appointmentsLoading);

  useEffect(() => {
    const connection = () => setBrowserOnline(navigator.onLine);
    const storage = (event: StorageEvent) => {
      if (event.key === offlineKey) setOfflineChanges(readDoctorOffline(offlineKey));
    };
    window.addEventListener('online', connection);
    window.addEventListener('offline', connection);
    window.addEventListener('storage', storage);
    return () => {
      window.removeEventListener('online', connection);
      window.removeEventListener('offline', connection);
      window.removeEventListener('storage', storage);
    };
  }, [offlineKey]);

  function keepOffline(update: (current: OfflineChanges) => OfflineChanges) {
    const saved = saveDoctorOffline(offlineKey, update);
    if (!saved) return false;
    setOfflineChanges(saved);
    return true;
  }

  function changeDerivation(app: Appointment, next: DerivationStatus) {
    if (online && !offlineChanges.derivations?.[app.id]) {
      void updateDerivationStatus(app.id, next);
      return;
    }
    const saved = keepOffline(current => ({
      ...current,
      derivations: {
        ...current.derivations,
        [app.id]: { previous: current.derivations?.[app.id]?.previous ?? app.derivationStatus ?? 'Sin derivación', next },
      },
    }));
    setOfflineMessage(saved ? 'Derivación guardada en este dispositivo. Pendiente de sincronizar.' : 'Este dispositivo no pudo guardar la derivación.');
  }

  function removePendingDerivation(id: string) {
    return keepOffline(current => {
      const derivations = { ...current.derivations };
      delete derivations[id];
      return { ...current, derivations };
    });
  }

  const [section, setSection] = useState<Section>('resumen');
  const sectionHeading = useRef<HTMLHeadingElement>(null);
  const focusNextSection = useRef(false);
  useEffect(() => {
    if (!focusNextSection.current) return;
    focusNextSection.current = false;
    sectionHeading.current?.focus({ preventScroll: true });
    sectionHeading.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [section]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filtros de orientaciones
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('todas');
  const [openAppointmentId, setOpenAppointmentId] = useState<string | null>(null);
  // Bandeja: "Por atender" (Programadas) o "Historial" (Realizadas, No asistió y Canceladas).
  const [inboxView, setInboxView] = useState<'activas' | 'historial'>('activas');
  const [historyLimit, setHistoryLimit] = useState(HISTORY_PAGE_SIZE);
  // Citas cerradas en esta visita: siguen a la vista hasta cambiar de pestaña.
  const [recentlyClosed, setRecentlyClosed] = useState<string[]>([]);
  const [inboxMessage, setInboxMessage] = useState('');
  // Lista de artículos del blog: búsqueda, filtro por estado y de a 8 para que no crezca sin fin.
  const [postQuery, setPostQuery] = useState('');
  const [postFilter, setPostFilter] = useState<'todos' | 'publicados' | 'borradores'>('todos');
  const filteredPosts = useMemo(
    () =>
      blogPosts.filter((post) =>
        (postFilter === 'todos' || (postFilter === 'publicados') === post.published) &&
        matchesSearchTerms([post.title, post.category, post.excerpt], postQuery)),
    [blogPosts, postFilter, postQuery],
  );
  const postPager = usePagedList(filteredPosts, 8);

  // Disponibilidad
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
  const [newSlotDate, setNewSlotDate] = useState(today);
  const [newSlot, setNewSlot] = useState('19:00');
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [scheduleViewFilter, setScheduleViewFilter] = useState<'proximos' | 'con_citas' | 'todos'>('proximos');
  // Orden de los bloques dentro de cada día: por hora (predeterminado) o con las citas primero.
  const [blockOrder, setBlockOrder] = useState<'hora' | 'reservadas'>('hora');
  const [slotTimeInputByDate, setSlotTimeInputByDate] = useState<Record<string, string>>({});
  const [slotErrorByDate, setSlotErrorByDate] = useState<Record<string, string>>({});

  // Blog CMS
  const [postTitle, setPostTitle] = useState('');
  const [postSlug, setPostSlug] = useState('');
  const [postDirty, setPostDirty] = useState(false);
  const [postBusy, setPostBusy] = useState(false);
  const postSaving = useRef(false);
  const [postMessage, setPostMessage] = useState('');
  const [postCategory, setPostCategory] = useState<BlogPost['category']>('Cuidados');
  const [postExcerpt, setPostExcerpt] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postCoverImage, setPostCoverImage] = useState('');
  const [postCoverAlt, setPostCoverAlt] = useState('');
  const [coverBusy, setCoverBusy] = useState(false);
  const [coverFeedback, setCoverFeedback] = useState('');
  const [coverError, setCoverError] = useState('');
  const coverUploadSeq = useRef(0);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourBannerDismissed, setTourBannerDismissed] = useState(true);
  const [autosavedBlogDraft, setAutosavedBlogDraft] = useState<BlogAutosaveDraft | null>(null);
  const [blogAutosavedAt, setBlogAutosavedAt] = useState('');
  const [postFieldErrors, setPostFieldErrors] = useState<{ title?: string; slug?: string; content?: string }>({});
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [previewPost, setPreviewPost] = useState<BlogPost | null>(null);
  const [postToDelete, setPostToDelete] = useState<BlogPost | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [restoredArticle, setRestoredArticle] = useState<OfflineArticle | null>(null);
  const editingBaseline = useRef<string | null>(null);
  const hasUnsavedChanges =
    postDirty &&
    (Boolean(editingPostId) ||
      Boolean(postTitle || postSlug || postExcerpt || postCoverImage || postCoverAlt || articlePlainText(postContent).trim()) ||
      postCategory !== 'Cuidados');
  const hasPendingOffline = Boolean(offlineChanges.article || Object.keys(offlineChanges.derivations ?? {}).length);
  const editor = useRef({ hasUnsavedChanges, restoredArticle });
  editor.current = { hasUnsavedChanges, restoredArticle };
  const offlineSyncRunning = useRef(false);

  useEffect(() => {
    const doctorId = doctorUser?.id;
    if (!online || !doctorId || !hasPendingOffline) return;
    const controller = new AbortController();
    const { signal } = controller;
    const review = new Set<string>();
    const headers = { 'Content-Type': 'application/json', 'x-cado-offline-owner': doctorId };

    function confirm(update: (current: OfflineChanges) => OfflineChanges) {
      const saved = saveDoctorOffline(offlineKey, update);
      if (saved) setOfflineChanges(saved);
      setOfflineMessage(saved
        ? 'Cambio sincronizado con el servidor.'
        : 'El servidor confirmó el cambio. El navegador no pudo borrar la copia local.');
    }

    async function flush() {
      if (signal.aborted || offlineSyncRunning.current) return;
      offlineSyncRunning.current = true;
      let confirmed = false;
      try {
        const pending = readDoctorOffline(offlineKey);
        for (const [id, derivation] of Object.entries(pending.derivations ?? {})) {
          if (signal.aborted) return;
          const signature = JSON.stringify([id, derivation]);
          if (review.has(signature)) continue;
          setSyncingDerivation(id);
          try {
            const result = await syncOfflineDerivation(id, derivation, headers, signal, () =>
              JSON.stringify(readDoctorOffline(offlineKey).derivations?.[id]) === JSON.stringify(derivation));
            if (signal.aborted) return;
            if (result === 'confirmed') {
              confirm(current => clearSyncedDerivation(current, id, derivation));
              confirmed = true;
            } else if (result === 'review') {
              review.add(signature);
              setOfflineMessage('Una derivación pendiente requiere revisión. Comprueba su estado en el servidor.');
            }
          } finally {
            setSyncingDerivation(null);
          }
        }

        const draft = pending.article;
        const signature = JSON.stringify(draft);
        if (!draft || review.has(signature) || signal.aborted || postSaving.current || editor.current.hasUnsavedChanges) return;
        postSaving.current = true;
        setPostBusy(true);
        try {
          const result = await syncOfflineArticle(draft, headers, signal, () =>
            JSON.stringify(readDoctorOffline(offlineKey).article) === signature);
          if (signal.aborted) return;
          if (result === 'confirmed') {
            confirm(current => clearSyncedArticle(current, draft));
            confirmed = true;
            if (JSON.stringify(editor.current.restoredArticle) === signature) {
              coverUploadSeq.current += 1;
              clearAutosaveDraft(doctorId, 'blog');
              setAutosavedBlogDraft(null);
              setBlogAutosavedAt('');
              editingBaseline.current = null;
              setRestoredArticle(null);
              setEditingPostId(null); setPostTitle(''); setPostSlug(''); setPostExcerpt(''); setPostContent('');
              setPostCoverImage(''); setPostCoverAlt(''); setCoverFeedback(''); setCoverError(''); setPostFieldErrors({});
              setPostCategory('Cuidados'); setPostDirty(false); setPostMessage('Borrador sincronizado con el servidor.');
            }
          } else if (result === 'review') {
            review.add(signature);
            setPostMessage('El borrador requiere revisión antes de enviarse. Puedes recuperarlo desde este dispositivo.');
            setOfflineMessage('Un borrador pendiente requiere revisión en Contenidos Blog.');
          }
        } finally {
          postSaving.current = false;
          setPostBusy(false);
        }
      } catch {
        if (!signal.aborted) setOfflineMessage('La sincronización sigue pendiente. Se reintentará al recuperar la conexión.');
      } finally {
        offlineSyncRunning.current = false;
        if (confirmed && !signal.aborted) void refreshSupabaseData();
      }
    }

    function retry() {
      if (navigator.locks) {
        void navigator.locks.request(offlineKey, { ifAvailable: true }, async lock => {
          if (lock) await flush();
        }).catch(() => { void flush(); });
      } else void flush();
    }

    retry();
    const timer = window.setInterval(retry, 15000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [doctorUser?.id, hasPendingOffline, offlineKey, online, refreshSupabaseData]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    const leave = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a') : null;
      if (!link || link.target === '_blank' || event.ctrlKey || event.metaKey || event.button !== 0 || link.href === window.location.href) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const targetHref = link.href;
      setConfirmDialog({
        title: 'Cambios sin guardar',
        message: 'Hay cambios sin guardar en el editor. ¿Quieres salir y descartarlos?',
        confirmLabel: 'Salir y descartar',
        tone: 'danger',
        onConfirm: () => {
          resetPostEditor();
          window.location.assign(targetHref);
        },
      });
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', leave, true);
    return () => { window.removeEventListener('beforeunload', warn); document.removeEventListener('click', leave, true); };
  }, [hasUnsavedChanges]);
  // Autoguardado local automático del editor de Blog (evita perder texto si se cierra la pestaña o expira la sesión)
  useEffect(() => {
    setAutosavedBlogDraft(readAutosaveDraft(doctorUser?.id, 'blog'));
  }, [doctorUser?.id]);

  const blogDraftRef = useRef({
    hasUnsavedChanges,
    editingPostId,
    title: postTitle,
    slug: postSlug,
    category: postCategory,
    excerpt: postExcerpt,
    content: postContent,
    coverImage: postCoverImage,
    coverAlt: postCoverAlt,
  });
  blogDraftRef.current = {
    hasUnsavedChanges,
    editingPostId,
    title: postTitle,
    slug: postSlug,
    category: postCategory,
    excerpt: postExcerpt,
    content: postContent,
    coverImage: postCoverImage,
    coverAlt: postCoverAlt,
  };

  const persistBlogDraftNow = useCallback(() => {
    const cur = blogDraftRef.current;
    if (!cur.hasUnsavedChanges) return;
    const saved = writeAutosaveDraft(doctorUser?.id, 'blog', {
      editingPostId: cur.editingPostId,
      title: cur.title,
      slug: cur.slug,
      category: cur.category,
      excerpt: cur.excerpt,
      content: cur.content,
      coverImage: cur.coverImage,
      coverAlt: cur.coverAlt,
    });
    if (saved) {
      setBlogAutosavedAt(saved.savedAt);
      setAutosavedBlogDraft(saved);
    }
  }, [doctorUser?.id]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const timer = setTimeout(persistBlogDraftNow, 600);
    return () => clearTimeout(timer);
  }, [hasUnsavedChanges, editingPostId, postTitle, postSlug, postCategory, postExcerpt, postContent, postCoverImage, postCoverAlt, persistBlogDraftNow]);

  useEffect(() => {
    const flush = () => persistBlogDraftNow();
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
    };
  }, [persistBlogDraftNow]);

  function restoreAutosavedBlogDraft() {
    if (!autosavedBlogDraft) return;
    coverUploadSeq.current += 1;
    const matched = autosavedBlogDraft.editingPostId
      ? blogPosts.find((p) => p.id === autosavedBlogDraft.editingPostId)
      : undefined;
    setEditingPostId(matched ? matched.id : null);
    editingBaseline.current = matched ? articleVersion(matched) : null;
    setPostTitle(autosavedBlogDraft.title);
    setPostSlug(matched ? autosavedBlogDraft.slug : '');
    setPostCategory(autosavedBlogDraft.category);
    setPostExcerpt(autosavedBlogDraft.excerpt);
    setPostContent(autosavedBlogDraft.content);
    setPostCoverImage(autosavedBlogDraft.coverImage || '');
    setPostCoverAlt(autosavedBlogDraft.coverAlt || '');
    setCoverFeedback('');
    setCoverError('');
    setPostFieldErrors({});
    setRestoredArticle(null);
    setPostDirty(true);
    setBlogAutosavedAt(autosavedBlogDraft.savedAt);
    setPostMessage('Borrador autoguardado recuperado. Puedes continuar editándolo.');
  }

  function resetPostEditor(clearAutosave = true) {
    coverUploadSeq.current += 1;
    blogDraftRef.current.hasUnsavedChanges = false;
    if (clearAutosave) {
      clearAutosaveDraft(doctorUser?.id, 'blog');
      setAutosavedBlogDraft(null);
    }
    setBlogAutosavedAt('');
    editingBaseline.current = null;
    setEditingPostId(null); setPostTitle(''); setPostSlug(''); setPostExcerpt(''); setPostContent(''); setPostCoverImage(''); setPostCoverAlt(''); setCoverFeedback(''); setCoverError(''); setPostFieldErrors({}); setPostCategory('Cuidados'); setPostDirty(false); setPostMessage(''); setRestoredArticle(null);
  }
  function requestDiscard(afterDiscard?: () => void) {
    if (postSaving.current) return;
    if (!hasUnsavedChanges) {
      resetPostEditor(false);
      afterDiscard?.();
      return;
    }
    setConfirmDialog({
      title: 'Cambios sin guardar',
      message: 'Hay cambios sin guardar en el artículo. ¿Quieres descartarlos?',
      confirmLabel: 'Descartar cambios',
      tone: 'danger',
      onConfirm: () => {
        resetPostEditor(true);
        afterDiscard?.();
      },
    });
  }
  function navigateSection(next: Section) {
    if (next === section) return;
    if (section === 'contenidos') {
      requestDiscard(() => {
        focusNextSection.current = true;
        setSection(next);
      });
      return;
    }
    focusNextSection.current = true;
    setSection(next);
  }

  // Desduplicación estricta de citas para evitar duplicados en memoria o estado local
  const uniqueAppointments = useMemo(() => {
    const seen = new Set<string>();
    return appointments.filter((app) => {
      const key = app.id || `${app.date}|${app.time}|${app.email}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [appointments]);

  const { scheduled, completed, derived } = useMemo(() => {
    let scheduledCount = 0;
    let completedCount = 0;
    const derivedList: Appointment[] = [];
    for (const a of uniqueAppointments) {
      if (a.status === 'Programada') scheduledCount++;
      else if (a.status === 'Realizada') completedCount++;
      if (a.derivationStatus ? a.derivationStatus === 'Derivada a Dentalink' : a.status === 'Derivada a Dentalink') {
        derivedList.push(a);
      }
    }
    return { scheduled: scheduledCount, completed: completedCount, derived: derivedList };
  }, [uniqueAppointments]);

  // Búsqueda sin tildes ni mayúsculas; luego se reparte entre "Por atender" e "Historial".
  const searchedAppointments = useMemo(
    () => uniqueAppointments.filter((appointment) => matchesAppointment(appointment, query)),
    [uniqueAppointments, query],
  );
  const inbox = useMemo(
    () => splitInbox(searchedAppointments, chileNow(), recentlyClosed),
    [searchedAppointments, recentlyClosed],
  );
  const activeCount = inbox.pendingClose.length + inbox.upcoming.length;
  const filteredHistory = useMemo(
    () => inbox.history.filter(
      (appointment) => statusFilter === 'todas' || appointment.status === statusFilter
    ),
    [inbox.history, statusFilter],
  );
  const visibleHistory = filteredHistory.slice(0, historyLimit);

  function showInboxView(next: 'activas' | 'historial') {
    if (next === inboxView) return;
    setInboxView(next);
    setRecentlyClosed([]);
    setHistoryLimit(HISTORY_PAGE_SIZE);
    setInboxMessage('');
  }

  // Cerrar una cita (Realizada, No asistió o Cancelada) no se puede deshacer en la base,
  // por eso se pide confirmación. La cita pasa sola al historial.
  function changeAppointmentStatus(app: Appointment, next: Appointment['status']) {
    if (next === app.status) return;
    if (app.status === 'Programada') {
      setConfirmDialog({
        title: 'Confirmar cierre de orientación',
        message: `¿Marcar la orientación de ${app.patientName} como «${next}»?`,
        detail: 'No podrá volver a «Programada» y pasará automáticamente al Historial.',
        confirmLabel: `Sí, marcar como ${next}`,
        tone: next === 'Cancelada' ? 'danger' : 'primary',
        onConfirm: async () => {
          const ok = await updateAppointmentStatus(app.id, next);
          if (!ok) return;
          setRecentlyClosed((prev) => (prev.includes(app.id) ? prev : [...prev, app.id]));
          setInboxMessage(`${app.patientName}: marcada como "${next}". Se moverá al Historial al cambiar de pestaña.`);
        },
      });
      return;
    }
    void updateAppointmentStatus(app.id, next);
  }

  // Tour guiado de la intranet (se sugiere una vez por profesional y siempre accesible arriba)
  useEffect(() => {
    const id = doctorUser?.id;
    if (!id) return;
    try {
      setTourBannerDismissed(localStorage.getItem(`cado_admin_tour_seen_v1_${id}`) === '1');
    } catch {
      setTourBannerDismissed(true);
    }
  }, [doctorUser?.id]);

  const markTourSeen = useCallback(() => {
    setTourBannerDismissed(true);
    const id = doctorUser?.id;
    if (!id) return;
    try {
      localStorage.setItem(`cado_admin_tour_seen_v1_${id}`, '1');
    } catch {}
  }, [doctorUser?.id]);

  const handleTourNavigate = useCallback((nextSection: AdminTourSection) => {
    setSection(nextSection);
  }, []);

  const handleCloseTour = useCallback(() => {
    setTourOpen(false);
    markTourSeen();
  }, [markTourSeen]);

  // Integración Google Calendar & Meet (RF-13)
  const [googleDoctor, setGoogleDoctor] = useState<{
    id: string;
    nombre: string;
    email: string;
    rol?: string;
    google_conectado: boolean;
    google_email?: string | null;
  } | null>(null);
  const [googleNotification, setGoogleNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchGoogleDoctorStatus = useCallback(async () => {
    const requestedDoctor = doctorUser?.id;
    if (!requestedDoctor) return;
    try {
      const res = await fetch('/api/doctores', { cache: 'no-store' });
      const json = await res.json();
      if (currentDoctorId.current === requestedDoctor && json.ok && Array.isArray(json.data) && json.data[0]?.id === requestedDoctor) {
        setGoogleDoctor(json.data[0]);
      }
    } catch {}
  }, [doctorUser?.id]);

  useLiveUpdates(
    { scope: 'doctor', doctorId: doctorUser?.id, authUserId: doctorUser?.auth_user_id, resources: ['profile'], skipInitialConnect: true },
    fetchGoogleDoctorStatus,
  );

  useEffect(() => {
    setQuery('');
    setStatusFilter('todas');
    setSection('resumen');
    setPostCategory('Cuidados');
    setNewBlockedDate('');
    setSlotTimeInputByDate({});
    setGoogleDoctor(null);
    setGoogleNotification(null);
    setOpenAppointmentId(null);
    setPreviewPost(null);
    setPostTitle('');
    setPostExcerpt('');
    setPostContent('');
    setEditingPostId(null);
    fetchGoogleDoctorStatus();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('google_success') === 'true') {
        setGoogleNotification({
          type: 'success',
          message: 'Cuenta de Google Calendar vinculada. Revisa tu conexión en Integraciones.',
        });
        setSection('integraciones');
      } else if (params.get('google_error')) {
        setGoogleNotification({
          type: 'error',
          message: `Error al vincular Google Calendar: ${params.get('google_error')}`,
        });
        setSection('integraciones');
      }
    }
  }, [doctorUser?.id]);

  const handleDisconnectGoogle = (doctorId: string) => {
    setConfirmDialog({
      title: 'Desvincular Google Calendar',
      message: '¿Deseas desvincular tu cuenta de Google Calendar y Meet?',
      detail: 'Las nuevas reservas no crearán eventos automáticos hasta que vuelvas a conectar la cuenta.',
      confirmLabel: 'Desvincular cuenta',
      tone: 'danger',
      onConfirm: async () => {
        try {
          const response = await fetch('/api/doctores', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'desconectar', doctorId }),
          });
          if (!response.ok) throw new Error();
          await fetchGoogleDoctorStatus();
          setGoogleNotification({
            type: 'success',
            message: 'Cuenta de Google Calendar desvinculada correctamente.',
          });
        } catch {
          setGoogleNotification({
            type: 'error',
            message: 'No se pudo desvincular la cuenta de Google Calendar. Intenta nuevamente.',
          });
        }
      },
    });
  };

  async function handleRefreshBackend() {
    setIsRefreshing(true);
    await refreshSupabaseData();
    setIsRefreshing(false);
  }

  async function handleSavePost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (postSaving.current || coverBusy) return;
    if (!online) { saveLocalArticle(); return; }
    const text = articlePlainText(postContent).trim();
    const trimmedTitle = postTitle.trim();
    const trimmedSlug = postSlug.trim();
    const nextFieldErrors: { title?: string; slug?: string; content?: string } = {};
    if (trimmedTitle.length < 3 || trimmedTitle.length > 180) {
      nextFieldErrors.title = 'Escribe un título de entre 3 y 180 caracteres.';
    }
    if (trimmedSlug && (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmedSlug) || trimmedSlug.length > 160)) {
      nextFieldErrors.slug = 'Usa solo minúsculas sin tildes, números y guiones (ej: cuidado-post-extraccion).';
    }
    if (!text) {
      nextFieldErrors.content = 'Escribe el contenido del artículo antes de guardar.';
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setPostFieldErrors(nextFieldErrors);
      setPostMessage('Revisa los campos marcados antes de guardar.');
      return;
    }
    setPostFieldErrors({});
    const submitted = articleDraft();
    const stored = readDoctorOffline(offlineKey).article;
    const syncedCopy = restoredArticle ?? (JSON.stringify(stored) === JSON.stringify(submitted) ? stored : undefined);
    postSaving.current = true; setPostBusy(true); setPostMessage('Guardando…');
    try {
      if (restoredArticle && editingPostId) {
        const response = await fetch('/api/blog?admin=1', { cache: 'no-store' });
        if (!response.ok) throw Error();
        const { data } = await response.json();
        const row = Array.isArray(data) ? data.find(item => item.id === editingPostId) : null;
        const latest = row && articleVersion({
          title: row.titulo, slug: row.slug, excerpt: row.resumen, content: row.cuerpo, category: row.categoria, published: row.publicado,
        });
        if (!row || row.publicado || latest !== restoredArticle.baseline) {
          setPostMessage('El artículo cambió en el servidor. Recupera el borrador como uno nuevo para conservar ambos textos.');
          return;
        }
      }
      const slug = postSlug.trim() || postTitle.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const content = {
        title: postTitle.trim(),
        slug,
        category: postCategory,
        excerpt: postExcerpt.trim() || text.slice(0, 140),
        content: postContent,
        coverImage: postCoverImage || undefined,
        coverAlt: postCoverAlt.trim() || undefined,
      };
      const saved = editingPostId ? await updateBlogPost(editingPostId, content) : await addBlogPost({ ...content, author: doctorUser?.nombre || 'Profesional CADO', readTime: '2 min de lectura', published: false });
      if (!saved) { setPostMessage('No se pudo guardar. Tu texto continúa en el editor.'); return; }
      const cleaned = !syncedCopy || keepOffline(current => clearSyncedArticle(current, syncedCopy));
      coverUploadSeq.current += 1;
      blogDraftRef.current.hasUnsavedChanges = false;
      clearAutosaveDraft(doctorUser?.id, 'blog');
      setAutosavedBlogDraft(null);
      setBlogAutosavedAt('');
      editingBaseline.current = null;
      setRestoredArticle(null);
      setEditingPostId(null); setPostTitle(''); setPostSlug(''); setPostExcerpt(''); setPostContent(''); setPostCoverImage(''); setPostCoverAlt(''); setCoverFeedback(''); setCoverError(''); setPostCategory('Cuidados'); setPostDirty(false);
      setPostMessage(cleaned ? 'Artículo guardado.' : 'Artículo guardado en el servidor. El navegador no pudo borrar la copia local.');
    } catch { setPostMessage('No se pudo verificar el artículo. Tu borrador sigue disponible.'); }
    finally { postSaving.current = false; setPostBusy(false); }
  }

  function articleDraft(): OfflineArticle {
    return {
      id: editingPostId,
      baseline: editingBaseline.current,
      title: postTitle, slug: postSlug, excerpt: postExcerpt, content: postContent, category: postCategory,
    };
  }

  function commitLocalArticle() {
    const article = articleDraft();
    if (!keepOffline(current => ({ ...current, article }))) {
      setPostMessage('El dispositivo no pudo guardar el borrador. El texto sigue en el editor.');
      return;
    }
    setRestoredArticle(article);
    setPostDirty(false);
    setPostMessage('Borrador guardado en este dispositivo. Pendiente de sincronizar.');
  }

  function saveLocalArticle() {
    const existing = blogPosts.find(post => post.id === editingPostId);
    if (editingPostId && (!existing || existing.published)) {
      setPostMessage('El guardado local está disponible para artículos nuevos o sin publicar.');
      return;
    }
    const stored = readDoctorOffline(offlineKey).article;
    if (stored && JSON.stringify(stored) !== JSON.stringify(restoredArticle)) {
      setConfirmDialog({
        title: 'Reemplazar borrador local',
        message: 'Ya existe otro borrador guardado en este dispositivo. ¿Quieres reemplazarlo?',
        confirmLabel: 'Reemplazar borrador',
        tone: 'danger',
        onConfirm: commitLocalArticle,
      });
      return;
    }
    commitLocalArticle();
  }

  function restoreLocalArticle(asNew = false) {
    const article = offlineChanges.article;
    if (!article) return;
    requestDiscard(() => {
      const current = blogPosts.find(post => post.id === article.id);
      if (!asNew && online && article.id && (!current || articleVersion(current) !== article.baseline)) {
        setPostMessage('El artículo cambió en el servidor. Puedes recuperar el texto como un borrador nuevo.');
        return;
      }
      coverUploadSeq.current += 1;
      setEditingPostId(asNew ? null : article.id);
      editingBaseline.current = asNew ? null : article.baseline;
      setPostTitle(article.title); setPostSlug(asNew ? '' : article.slug);
      setPostExcerpt(article.excerpt); setPostContent(article.content); setPostCategory(article.category);
      setPostCoverImage(''); setPostCoverAlt(''); setCoverFeedback(''); setCoverError(''); setPostFieldErrors({});
      setRestoredArticle(article); setPostDirty(false);
      setPostMessage('Borrador recuperado. Puedes revisarlo antes de enviarlo.');
    });
  }
  function editPost(post: BlogPost) {
    requestDiscard(() => {
      coverUploadSeq.current += 1;
      editingBaseline.current = articleVersion(post);
      setEditingPostId(post.id); setPostTitle(post.title); setPostSlug(post.slug); setPostCategory(post.category); setPostExcerpt(post.excerpt); setPostContent(post.content); setPostCoverImage(post.coverImage || ''); setPostCoverAlt(post.coverAlt || ''); setCoverFeedback(''); setCoverError(''); setPostFieldErrors({}); setPostDirty(false);
      window.scrollTo({ top: 300, behavior: 'smooth' });
    });
  }
  async function handleUploadCoverImage(file: File | undefined) {
    if (!file || coverBusy) return;
    if (file.size > MAX_BLOG_IMAGE_BYTES) {
      setCoverFeedback('');
      setCoverError('La imagen de portada debe pesar como máximo 5 MB.');
      return;
    }
    const seq = ++coverUploadSeq.current;
    setCoverBusy(true);
    setCoverError('');
    setCoverFeedback('Comprimiendo portada a WebP…');
    try {
      const preparedFile = await prepareImageForUpload(file);
      const form = new FormData();
      form.set('imagen', preparedFile);
      form.set('alt', postCoverAlt.trim());
      const res = await fetch('/api/blog/imagen', { method: 'POST', body: form });
      const result = await res.json();
      if (!res.ok || !result.ok || !result.url) {
        throw new Error(result.error || 'No se pudo comprimir la portada.');
      }
      if (coverUploadSeq.current !== seq) return;
      setPostCoverImage(result.url);
      setPostDirty(true);
      setCoverFeedback(`Comprimida a WebP (${formatBytes(result.originalBytes)} → ${formatBytes(result.compressedBytes)} · -${result.savedPercent} %).`);
    } catch (error) {
      if (coverUploadSeq.current !== seq) return;
      setCoverFeedback('');
      setCoverError(error instanceof Error ? error.message : 'No se pudo subir la imagen.');
    } finally {
      if (coverUploadSeq.current === seq) setCoverBusy(false);
    }
  }
  async function mutatePost(action: () => Promise<boolean>) {
    if (postSaving.current) return;
    postSaving.current = true; setPostBusy(true);
    try { setPostMessage(await action() ? 'Cambio guardado.' : 'No se pudo guardar el cambio.'); }
    finally { postSaving.current = false; setPostBusy(false); }
  }

  async function confirmDeletePost() {
    if (!postToDelete || postSaving.current) return;
    postSaving.current = true;
    setPostBusy(true);
    setDeleteError('');
    try {
      if (!await deleteBlogPost(postToDelete.id)) throw new Error();
      if (editingPostId === postToDelete.id) resetPostEditor();
      setPostToDelete(null);
      setPostMessage('Artículo eliminado.');
      requestAnimationFrame(() => sectionHeading.current?.focus({ preventScroll: true }));
    } catch {
      setDeleteError('No se pudo eliminar el artículo. Vuelve a intentarlo.');
    } finally {
      postSaving.current = false;
      setPostBusy(false);
    }
  }

  const agendaRunning = useRef(false);
  const [agendaBusy, setAgendaBusy] = useState(false);
  const [agendaMessage, setAgendaMessage] = useState('');
  // Bloques (fecha|hora) que se están guardando ahora y la dirección de la operación ('add' o 'remove'),
  // para que crear/generar bloques jamás muestre "Quitando bloque…" mientras se sincroniza el lote.
  const [pendingAgendaSlots, setPendingAgendaSlots] = useState<string[]>([]);
  const [pendingAgendaAction, setPendingAgendaAction] = useState<'add' | 'remove' | null>(null);
  async function saveAgenda(
    slots: string[],
    save?: (slot: string) => Promise<boolean>,
    action: 'add' | 'remove' = 'add',
  ) {
    if (agendaRunning.current) return false;
    const uniqueSlots = [...new Set(slots)];
    if (uniqueSlots.length === 0) {
      setAgendaMessage(
        action === 'add'
          ? 'Todos los bloques estándar para ese período ya están habilitados.'
          : 'No había bloques disponibles para quitar.',
      );
      return false;
    }
    agendaRunning.current = true;
    const owner = currentDoctorId.current;
    const deferRefresh = !save && uniqueSlots.length > 1;
    setAgendaBusy(true);
    setPendingAgendaAction(action);
    setPendingAgendaSlots(uniqueSlots);
    setAgendaMessage('Guardando cambios de agenda…');
    try {
      const result = await saveSlotBatch(uniqueSlots, async (slot) => {
        if (currentDoctorId.current !== owner) return false;
        if (save) return save(slot);
        return toggleSlotAvailability(slot, deferRefresh ? { skipRefresh: true } : undefined);
      });
      if (currentDoctorId.current !== owner) return false;
      if (deferRefresh && result.saved > 0) {
        await refreshAvailability?.();
        if (currentDoctorId.current !== owner) return false;
      }
      setAgendaMessage(`Se guardaron ${result.saved} cambios.${result.failed ? ` No se pudieron guardar ${result.failed}; revisa la conexión y vuelve a intentarlo.` : ''}`);
      return result.failed === 0 && result.saved > 0;
    } finally {
      agendaRunning.current = false;
      setAgendaBusy(false);
      setPendingAgendaAction(null);
      setPendingAgendaSlots([]);
    }
  }
  async function handleGenerateCalamaEveningSlots() {
    if (!newSlotDate) return;
    if (blockedDates.includes(newSlotDate)) return;
    const occupied = appointments.filter(a => a.status === 'Programada').map(a => `${a.date}|${a.time}`);
    await saveAgenda(standardSlotsForDate(newSlotDate, availableSlots, occupied), undefined, 'add');
  }
  // Bloques manuales: a diferencia de la semana estándar (19:00–19:45), aceptan cualquier
  // hora en pasos de 5 minutos hasta las 23:45, siempre que no se crucen con otro bloque o
  // cita del día (cada sesión dura 15 minutos). PostgreSQL aplica las mismas reglas.
  function manualSlotProblem(dateStr: string, time: string): string | null {
    if (!dateStr || !time) return 'Elige una fecha y una hora.';
    if (!validSlotTime(time)) {
      return 'Usa una hora en pasos de 5 minutos (por ejemplo 10:05 o 10:10), hasta las 23:45.';
    }
    if (!futureChileBookableSlot(dateStr, time)) return 'Esa fecha y hora ya pasaron.';
    if (blockedDates.includes(dateStr)) {
      return 'Esta fecha está bloqueada. Desbloquéala antes de habilitar horarios.';
    }
    const bookedTimes = appointments
      .filter((app) => app.date === dateStr && app.status === 'Programada')
      .map((app) => app.time);
    if (bookedTimes.includes(time)) return 'Ese horario ya tiene una reserva. La cita se conserva.';
    const freeTimes = availableSlots
      .filter((slot) => slot.startsWith(`${dateStr}|`))
      .map((slot) => slot.split('|')[1]);
    if (freeTimes.includes(time)) return 'Ese bloque ya está habilitado.';
    const clash = [...freeTimes, ...bookedTimes].sort().find((other) => slotsOverlap(other, time));
    if (clash) {
      return `Se cruza con el bloque de las ${clash}. Deja al menos 15 minutos entre bloques.`;
    }
    return null;
  }

  async function handleEnableSlot() {
    const problem = manualSlotProblem(newSlotDate, newSlot);
    if (problem) {
      setAgendaMessage(problem);
      return;
    }
    await saveAgenda([`${newSlotDate}|${newSlot}`], undefined, 'add');
  }

  // Agrupación y gestión avanzada de agenda por fecha
  const scheduleByDate = useMemo(() => {
    const datesSet = new Set<string>();

    availableSlots.forEach((slot) => {
      const [d] = slot.split('|');
      if (d) datesSet.add(d);
    });

    appointments
      .filter((a) => a.status === 'Programada')
      .forEach((a) => {
        if (a.date) datesSet.add(a.date);
      });

    let sortedDates = Array.from(datesSet).sort();

    if (scheduleViewFilter === 'proximos') {
      sortedDates = sortedDates.filter((d) => d >= today);
    } else if (scheduleViewFilter === 'con_citas') {
      sortedDates = sortedDates.filter((d) =>
        appointments.some((a) => a.date === d && a.status === 'Programada')
      );
    }

    return sortedDates.map((dateStr) => {
      const freeTimes = availableSlots
        .filter((s) => s.startsWith(`${dateStr}|`))
        .map((s) => s.split('|')[1])
        .sort();

      const bookedApps = appointments.filter(
        (a) => a.date === dateStr && a.status === 'Programada'
      );

      return {
        date: dateStr,
        freeTimes,
        bookedApps,
        totalItems: freeTimes.length + bookedApps.length,
        isBlocked: blockedDates.includes(dateStr),
      };
    });
  }, [availableSlots, appointments, blockedDates, scheduleViewFilter, today]);

  const upcomingDaysCount = useMemo(() => {
    const dates = new Set<string>();
    availableSlots.forEach((slot) => {
      const [d] = slot.split('|');
      if (d && d >= today) dates.add(d);
    });
    appointments
      .filter((a) => a.status === 'Programada' && a.date >= today)
      .forEach((a) => dates.add(a.date));
    return dates.size;
  }, [availableSlots, appointments, today]);

  function formatFullDate(dateStr: string) {
    try {
      const dateObj = new Date(`${dateStr}T12:00:00Z`);
      const formatted = dateObj.toLocaleDateString('es-CL', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      });
      return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    } catch {
      return dateStr;
    }
  }

  function getRelativeDateLabel(dateStr: string) {
    if (dateStr === today) return 'Hoy';
    try {
      const t1 = new Date(`${dateStr}T12:00:00Z`).getTime();
      const t2 = new Date(`${today}T12:00:00Z`).getTime();
      const diffDays = Math.round((t1 - t2) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) return 'Mañana';
      if (diffDays === -1) return 'Ayer';
      if (diffDays < -1) return 'Pasado';
      return `En ${diffDays} días`;
    } catch {
      return '';
    }
  }

  async function handleGenerateWeek() {
    const occupied = appointments.filter(a => a.status === 'Programada').map(a => `${a.date}|${a.time}`);
    await saveAgenda(standardWeekSlots(availableSlots, blockedDates, occupied), undefined, 'add');
  }

  const maxSlotDate = useMemo(() => {
    const [y, m, d] = today.split('-').map(Number);
    const max = new Date(Date.UTC(y, m - 1, d + 30));
    return `${max.getUTCFullYear()}-${String(max.getUTCMonth() + 1).padStart(2, '0')}-${String(max.getUTCDate()).padStart(2, '0')}`;
  }, [today]);

  function handleClearDateSlots(dateStr: string) {
    const dateSlots = availableSlots.filter((s) => s.startsWith(`${dateStr}|`));
    if (dateSlots.length === 0) return;
    setConfirmDialog({
      title: 'Quitar bloques disponibles',
      message: `¿Quitar los ${dateSlots.length} bloques disponibles para el ${dateStr}?`,
      detail: 'Las citas ya reservadas por pacientes se conservan intactas.',
      confirmLabel: 'Quitar bloques',
      tone: 'danger',
      onConfirm: async () => {
        await saveAgenda(dateSlots, undefined, 'remove');
      },
    });
  }

  async function handleAddStandardSlotsForDate(dateStr: string) {
    if (blockedDates.includes(dateStr)) return;
    const occupied = appointments.filter(a => a.status === 'Programada').map(a => `${a.date}|${a.time}`);
    await saveAgenda(standardSlotsForDate(dateStr, availableSlots, occupied), undefined, 'add');
  }

  async function handleAddCustomSlotToDate(dateStr: string) {
    const time = slotTimeInputByDate[dateStr] || '';
    const problem = manualSlotProblem(dateStr, time);
    setSlotErrorByDate((prev) => ({ ...prev, [dateStr]: problem || '' }));
    if (problem) return;
    if (!await saveAgenda([`${dateStr}|${time}`], undefined, 'add')) {
      setSlotErrorByDate((prev) => ({
        ...prev,
        [dateStr]: 'No se pudo guardar el bloque. Revisa la conexión o que no se cruce con otro bloque.',
      }));
      return;
    }
    setSlotTimeInputByDate((prev) => ({ ...prev, [dateStr]: '' }));
  }

  // =========================================================================
  // PANTALLA DE ACCESO CLÍNICO (LOGIN)
  // =========================================================================
  if (!isDoctorLoggedIn) return <DoctorLoginForm />;

  // =========================================================================
  // PANEL ADMINISTRATIVO PRINCIPAL (AUTENTICADO)
  // =========================================================================
  const rawTitle = sectionTitles[section];
  const title = {
    ...rawTitle,
    title: section === 'resumen'
      ? `Panel Clínico · ${doctorUser?.nombre || 'Profesional CADO'}`
      : rawTitle.title,
  };

  // Tarjeta de una orientación (se usa en "Por atender" y en el "Historial").
  function renderAppointmentCard(app: Appointment, variant: 'pendiente' | 'proxima' | 'historial') {
    const cleanPhone = app.phone.replace(/[^0-9]/g, '');
    const waHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
      `Hola ${app.patientName}, le saluda ${doctorUser?.nombre || 'su profesional'} de CADO Odontología Calama respecto a su Sesión de Acercamiento Virtual (SAV) del ${app.date} a las ${app.time} hrs.`,
    )}`;
    const soundCue = app.comfortProfile.tes
      ? app.comfortProfile.tes.music || 'Sin preferencia musical'
      : app.comfortProfile.soundPreference === 'silencio'
      ? 'Silencio total'
      : 'Música suave';
    const anxietyCue = app.questionnaire?.feeling && app.questionnaire.feeling !== 'no_responde'
      ? app.questionnaire.feeling
      : null;

    return (
      <article
        key={app.id}
        className={`rounded-2xl border bg-white p-5 shadow-xs transition-colors hover:border-[#A14B92]/45 ${variant === 'pendiente' ? 'border-l-4 border-amber-500 border-y-[#E2E7E7] border-r-[#E2E7E7]' : 'border-[#E2E7E7]'} ${recentlyClosed.includes(app.id) ? 'opacity-75' : ''}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#F8EFF6] px-2 py-0.5 font-mono text-[11px] font-bold text-[#8A3D7D]">
                {app.id}
              </span>
              <span className="text-xs font-semibold text-[#513D49]">
                {app.date} · {app.time} hrs
              </span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${app.syncStatus === 'Sincronizado' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
                Google: {app.syncStatus === 'Sincronizado' ? 'Sincronizado' : 'Pendiente'}
              </span>
            </div>

            <h2 className="font-title text-2xl font-semibold leading-tight text-[#513D49]">
              {app.patientName}
            </h2>

            <p className="text-xs text-[#5C4E57]">
              {app.email} · {app.phone}
            </p>

            {/* Resumen de confort visible en 1 segundo */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="rounded-full border border-[#E2E7E7] bg-[#F6F8F8] px-2.5 py-0.5 text-[11px] font-medium text-[#513D49]">
                Ambiente: {soundCue}
              </span>
              {anxietyCue && (
                <span className="rounded-full border border-[#A14B92]/25 bg-[#F8EFF6] px-2.5 py-0.5 text-[11px] font-semibold text-[#8A3D7D]">
                  Sensibilidad: {anxietyCue}
                </span>
              )}
              {app.comfortProfile.handSignalPledge && (
                <span className="rounded-full border border-[#E2E7E7] bg-[#F6F8F8] px-2.5 py-0.5 text-[11px] font-medium text-[#513D49]">
                  Señal de mano activa
                </span>
              )}
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  app.questionnaire
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-[#F6F8F8] text-[#766C75]'
                }`}
              >
                {app.questionnaire ? '✓ Cuestionario completo' : 'Sin cuestionario'}
              </span>
            </div>

            {variant === 'pendiente' && !recentlyClosed.includes(app.id) && (
              <p className="pt-1 text-xs font-semibold text-amber-800">
                La hora ya pasó: cierra la cita para mantener tu bandeja al día.
              </p>
            )}
            {recentlyClosed.includes(app.id) && (
              <p className="pt-1 text-xs font-semibold text-[#8A3D7D]">
                Cerrada recién · se moverá al Historial al cambiar de pestaña.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                app.status === 'Programada'
                  ? 'bg-emerald-100 text-emerald-800'
                  : app.status === 'Realizada'
                  ? 'bg-[#F8EFF6] text-[#8A3D7D]'
                  : 'bg-[#F6F8F8] text-[#5C4E57]'
              }`}
            >
              {app.status}
            </span>

            {variant === 'pendiente' && app.status === 'Programada' && (
              <button
                type="button"
                onClick={() => changeAppointmentStatus(app, 'Realizada')}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Marcar realizada</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setOpenAppointmentId(app.id)}
              className="btn-cado-primary rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Ver Ficha Clínica
            </button>
          </div>
        </div>

        {/* ACCIONES RÁPIDAS DE LA CITA */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E7E7] pt-3.5">
          <div className="flex flex-wrap gap-2">
            {app.meetLink && variant !== 'historial' && (
              <a
                href={app.meetLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#A14B92]/35 bg-[#F8EFF6] px-3 py-1.5 text-xs font-bold text-[#8A3D7D] hover:bg-[#F1DFEE]"
              >
                <Video className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Entrar a Google Meet</span>
              </a>
            )}

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>

            <a
              href={`tel:${app.phone}`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E2E7E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#513D49] hover:border-[#A14B92]"
            >
              <Phone className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
              <span>Llamar</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-semibold text-[#5C4E57]">
              Estado:
              <select
                value={app.status}
                disabled={app.status === 'Cancelada'}
                onChange={(e) => changeAppointmentStatus(app, e.target.value as Appointment['status'])}
                className="ml-2 rounded-xl border border-[#C6CFD0] bg-white px-3 py-1.5 text-xs font-semibold text-[#513D49] disabled:opacity-60"
              >
                <option value="Programada" disabled={app.status !== 'Programada'}>Programada</option>
                <option value="Realizada">Realizada</option>
                <option value="No asistió">No asistió</option>
                <option value="Cancelada">Cancelada</option>
              </select>
            </label>

            <label className="text-xs font-semibold text-[#5C4E57]">
              Derivación:
              <select
                value={offlineChanges.derivations?.[app.id]?.next ?? app.derivationStatus ?? 'Sin derivación'}
                disabled={Boolean(syncingDerivation)}
                onChange={(e) => changeDerivation(app, e.target.value as DerivationStatus)}
                className="ml-2 rounded-xl border border-[#C6CFD0] bg-white px-3 py-1.5 text-xs font-semibold text-[#513D49]"
              >
                <option value="Sin derivación">Sin derivación</option>
                <option value="Pendiente presencial">Pendiente presencial</option>
                <option value="Derivada a Dentalink">Derivada a Dentalink</option>
              </select>
            </label>
            {offlineChanges.derivations?.[app.id] && <div className="flex flex-wrap items-center gap-2 text-xs">
              <span>Pendiente · Estado del servidor: {app.derivationStatus ?? 'Sin derivación'}</span>
              {syncingDerivation === app.id && <span role="status">Sincronizando…</span>}
              <button type="button" className="btn-cado-secondary px-3 text-xs" disabled={Boolean(syncingDerivation)}
                onClick={() => {
                  if (removePendingDerivation(app.id)) setOfflineMessage('Derivación local descartada.');
                }}>Descartar cambio local</button>
            </div>}
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F8F8] text-[#513D49] lg:grid lg:grid-cols-[288px_minmax(0,1fr)]">
      {/* SIDEBAR DE NAVEGACIÓN */}
      <aside className="relative overflow-hidden border-b border-[#E2E7E7] bg-white px-6 py-6 shadow-[4px_0_24px_-20px_rgba(81,61,73,0.18)] lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#B3BFBF] via-[#A14B92] to-[#B3BFBF]" aria-hidden="true" />
        <div className="flex items-center justify-between gap-4 pt-1">
          <Image
            src="/brand/image2.png"
            alt="CADO Odontología"
            width={140}
            height={48}
            className="h-10 w-auto object-contain"
          />
          <span className="rounded-full border border-[#A14B92]/25 bg-[#F8EFF6] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8A3D7D]">
            Intranet
          </span>
        </div>

        <div className="mt-7 hidden rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-4 lg:block">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8A3D7D]">
            Espacio Clínico
          </p>
          <h2 className="mt-1 font-title text-2xl font-semibold leading-snug text-[#513D49]">
            {doctorUser?.nombre || 'Profesional CADO'}
          </h2>
          <p className="mt-0.5 text-xs text-[#5C4E57]">{doctorUser?.rol || 'CADO Odontología · Calama'}</p>
        </div>

        {/* MENÚ DE SECCIONES AGRUPADO POR FLUJO CLÍNICO */}
        <nav
          data-tour="sidebar-nav"
          aria-label="Secciones del panel clínico"
          className="mt-5 space-y-4 pb-2 lg:mt-6 lg:overflow-y-auto"
        >
          {navigationGroups.map((group) => (
            <div key={group.group} className="space-y-1">
              <p className="hidden px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#766C75] lg:block">
                {group.group}
              </p>
              <div className="flex flex-wrap gap-1.5 lg:flex-col lg:gap-0.5">
                {group.items.map(({ id, label, icon: Icon }) => {
                  const isCurrent = section === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => navigateSection(id)}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`flex min-h-10 items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-xs font-semibold transition-colors lg:w-full ${
                        isCurrent
                          ? 'bg-[#A14B92] text-white shadow-xs'
                          : 'text-[#5C4E57] hover:bg-[#F8EFF6]/70 hover:text-[#513D49]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                      {id === 'orientaciones' && (scheduled > 0 || inbox.pendingClose.length > 0) && (
                        <span
                          className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            isCurrent
                              ? 'bg-white text-[#8A3D7D]'
                              : inbox.pendingClose.length > 0
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-[#F8EFF6] text-[#8A3D7D]'
                          }`}
                        >
                          {scheduled}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* PIE DE SIDEBAR */}
        <div className="mt-auto hidden space-y-3 border-t border-[#E2E7E7] pt-5 lg:block">
          <div className="flex items-center gap-2 text-xs text-[#5C4E57]">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                online ? 'bg-[#10B981] animate-pulse motion-reduce:animate-none' : 'bg-amber-400'
              }`}
            />
            <span className="truncate font-medium">
              {!online ? 'Sin conexión' : realtimeConnected ? 'En vivo (Automático)' : 'Base de datos en línea'}
            </span>
          </div>

          <Link
            href="/"
            className="cado-link-sweep text-xs"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ver sitio público</span>
          </Link>
        </div>
      </aside>

      {/* ÁREA DE CONTENIDO */}
      <div className="min-w-0">
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E7E7] bg-white/95 px-6 py-4 shadow-[0_6px_24px_-20px_rgba(81,61,73,0.22)] backdrop-blur-md sm:px-9">
          <div className="space-y-1">
            <span className="section-eyebrow text-[10px]">
              CADO · {title.eyebrow}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-[#513D49]">Portal de Gestión Clínica</p>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none" />
                {authMethod === 'supabase' ? 'Sesión Verificada' : 'Sesión Clínica'} · {doctorUser?.nombre || doctorUser?.email || 'Profesional CADO'}
              </span>
            </div>
          </div>

          <div data-tour="realtime-bar" className="flex flex-wrap items-center gap-2.5">
            {/* INDICADOR DE REALTIME WEBSOCKETS */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                realtimeConnected
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
              title={realtimeConnected ? 'Sincronización instantánea activa' : 'Actualización periódica de la agenda'}
            >
              <span className="relative flex h-2 w-2">
                {realtimeConnected && (
                  <span className="absolute inline-flex h-full w-full animate-ping motion-reduce:animate-none rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    realtimeConnected ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
              </span>
              <span>{realtimeConnected ? 'En vivo' : 'Actualización periódica'}</span>
            </div>

            <button
              type="button"
              onClick={() => setTourOpen(true)}
              aria-label="Abrir tour guiado de la intranet"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#A14B92]/25 bg-[#F8EFF6] px-3.5 py-1.5 text-xs font-semibold text-[#8A3D7D] transition hover:border-[#A14B92]/50 hover:bg-[#F1DFEE]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
              <span className="hidden sm:inline">Tour guiado</span>
            </button>

            <button
              type="button"
              onClick={handleRefreshBackend}
              disabled={isRefreshing}
              aria-label="Actualizar vista del panel"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C6CFD0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#513D49] transition hover:border-[#A14B92] hover:bg-[#F8EFF6] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#A14B92] ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Actualizar vista</span>
            </button>

            <button
              type="button"
              onClick={() => requestDiscard(() => void logoutDoctor())}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#9F2135]/25 bg-[#FFF5F6] px-3.5 py-1.5 text-xs font-semibold text-[#9F2135] transition hover:bg-red-100"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </header>

        {/* CUERPO PRINCIPAL SEGÚN SECCIÓN */}
        <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-9 sm:py-10">
          {!tourBannerDismissed && !tourOpen && (
            <aside
              aria-label="Bienvenida al tour de la intranet"
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5D3E2] bg-gradient-to-r from-[#F8EFF6] via-white to-[#F8EFF6] px-5 py-4 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#A14B92] text-white shadow-xs">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#513D49]">
                    ¿Primera vez en la Intranet Clínica de CADO?
                  </p>
                  <p className="text-xs leading-5 text-[#665D66]">
                    Recorre cada módulo en 1 minuto: agenda SAV, disponibilidad, guías PDF, blog, testimonios y Google Calendar.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTourOpen(true)}
                  className="btn-cado-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Iniciar tour</span>
                </button>
                <button
                  type="button"
                  onClick={markTourSeen}
                  className="btn-cado-secondary rounded-xl px-3 py-2 text-xs font-semibold"
                >
                  Omitir
                </button>
              </div>
            </aside>
          )}
          {googleNotification && (
            <aside
              aria-label="Notificación de Google Calendar"
              className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-medium shadow-sm ${
                googleNotification.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              <span>{googleNotification.message}</span>
              <button
                type="button"
                onClick={() => setGoogleNotification(null)}
                className="rounded-lg px-2 py-1 hover:bg-black/5"
              >
                ✕
              </button>
            </aside>
          )}
          {/* BANNER DE NOTIFICACIÓN DE SINCRONIZACIÓN EN TIEMPO REAL */}
          {lastRealtimeEvent && (
            <aside
              aria-label="Sincronización en tiempo real"
              className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs font-medium text-emerald-900 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping motion-reduce:animate-none rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                </span>
                <span>
                  <strong>Última actualización:</strong> {new Date(lastRealtimeEvent).toLocaleTimeString('es-CL', { timeZone: 'America/Santiago', hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </div>
              <span className="rounded-full bg-emerald-200/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                Auto-sync
              </span>
            </aside>
          )}

          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E7E7] pb-5">
            <div className="min-w-0">
              <span className="section-eyebrow">{title.eyebrow}</span>
              <h1 ref={sectionHeading} tabIndex={-1} className="mt-1.5 font-title text-3xl font-semibold text-[#513D49] sm:text-4xl">
                {title.title}
              </h1>
              <p role="status" className="text-xs font-semibold text-[#8A3D7D] empty:hidden">
                {!online && 'Sin conexión. Puedes guardar borradores y derivaciones en este dispositivo. '}
                {offlineChanges.article && 'Un borrador local pendiente. '}
                {Object.keys(offlineChanges.derivations ?? {}).length > 0 &&
                  `${Object.keys(offlineChanges.derivations ?? {}).length} derivaciones pendientes. `}
                {offlineMessage}
              </p>
              <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#5C4E57] sm:text-sm">
                {title.description}
              </p>
            </div>
            {section === 'resumen' && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => navigateSection('disponibilidad')}
                  className="btn-cado-primary inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Abrir horarios</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateSection('orientaciones')}
                  className="btn-cado-secondary inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  <Users className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
                  <span>Ir a bandeja</span>
                </button>
              </div>
            )}
          </div>

          {/* =============================================================== */}
          {/* SECCIÓN 1: RESUMEN GENERAL                                      */}
          {/* =============================================================== */}
          {appointmentsError && <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            <p className="font-semibold">{appointmentsError}</p>
            <p className="mt-1">{appointments.length
              ? 'Se muestran los últimos datos confirmados; pueden estar desactualizados.'
              : 'El historial no está disponible. No se ha confirmado que esté vacío.'}</p>
            <button type="button" disabled={appointmentsLoading} onClick={() => refreshSupabaseData()}
              className="btn-cado-secondary mt-3 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50">
              {appointmentsLoading ? 'Reintentando historial…' : 'Reintentar historial'}
            </button>
          </div>}
          {appointmentsLoading && appointments.length === 0 && (section === 'resumen' || section === 'orientaciones' || section === 'derivaciones') && (
            <p role="status" className="text-sm text-[#766C75]">
              Cargando historial…
            </p>
          )}
          {section === 'resumen' && (
            <div className="space-y-6">
              {inbox.pendingClose.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-xs text-amber-950">
                  <div className="flex items-center gap-2.5">
                    <Clock3 className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                    <span>
                      Tienes <strong>{inbox.pendingClose.length} {inbox.pendingClose.length === 1 ? 'orientación' : 'orientaciones'}</strong> cuya hora ya pasó y falta cerrar.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setInboxView('activas');
                      navigateSection('orientaciones');
                    }}
                    className="rounded-xl bg-amber-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-900"
                  >
                    Cerrar ahora →
                  </button>
                </div>
              )}

              <div data-tour="resumen-kpis" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Orientaciones programadas"
                  value={clinicalUnavailable ? '—' : scheduled}
                  detail="Ir a bandeja activa"
                  icon={CalendarDays}
                  onClick={() => {
                    setInboxView('activas');
                    navigateSection('orientaciones');
                  }}
                />
                <StatCard
                  label="Orientaciones realizadas"
                  value={clinicalUnavailable ? '—' : completed}
                  detail="Ver historial clínico"
                  icon={CheckCircle2}
                  onClick={() => {
                    setInboxView('historial');
                    navigateSection('orientaciones');
                  }}
                />
                <StatCard
                  label="Derivadas a Dentalink"
                  value={clinicalUnavailable ? '—' : derived.length}
                  detail="Seguimiento presencial"
                  icon={ArrowRight}
                  onClick={() => navigateSection('derivaciones')}
                />
                <StatCard
                  label="Bloques virtuales"
                  value={availableSlots.length}
                  detail={availableSlots.length === 0 ? 'Sin horarios abiertos' : 'Gestionar disponibilidad'}
                  icon={Clock3}
                  alert={availableSlots.length === 0}
                  onClick={() => navigateSection('disponibilidad')}
                />
              </div>

              <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
                {/* PRÓXIMAS ORIENTACIONES CON ACCIÓN DIRECTA A MEET Y FICHA */}
                <section className="space-y-4 rounded-3xl border border-[#E2E7E7] bg-white p-6 shadow-xs sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="font-title text-2xl font-semibold text-[#513D49]">
                        Próximas orientaciones
                      </h2>
                      <p className="text-xs text-[#5C4E57]">
                        Acceso directo a ficha TES y sala Google Meet
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection('orientaciones')}
                      className="text-xs font-bold text-[#8A3D7D] hover:underline"
                    >
                      Ver todas ({appointments.length}) →
                    </button>
                  </div>

                  {scheduled === 0 ? (
                    <div className="space-y-2 rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-8 text-center">
                      <CalendarDays className="mx-auto h-8 w-8 text-[#B3BFBF]" />
                      <p className="text-sm font-semibold text-[#513D49]">
                        {clinicalUnavailable ? 'Historial no disponible' : 'No hay orientaciones pendientes'}
                      </p>
                      <p className="text-xs text-[#5C4E57]">
                        {clinicalUnavailable ? 'Espera la carga o vuelve a intentarlo.' : 'Las nuevas reservas aparecerán aquí automáticamente.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {appointments
                        .filter((a) => a.status === 'Programada')
                        .slice(0, 5)
                        .map((a) => (
                          <div
                            key={a.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8]/60 p-4 transition-colors hover:border-[#A14B92]/50 hover:bg-white"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <strong className="block truncate text-sm font-semibold text-[#513D49]">
                                {a.patientName}
                              </strong>
                              <p className="text-xs text-[#5C4E57]">
                                {a.date} · {a.time} hrs ·{' '}
                                <span className="font-semibold text-[#8A3D7D]">
                                  {a.comfortProfile.tes ? (a.comfortProfile.tes.music || 'Sin preferencia musical') : a.comfortProfile.soundPreference === 'silencio'
                                    ? 'Silencio'
                                    : 'Música suave'}
                                </span>
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {a.meetLink && (
                                <a
                                  href={a.meetLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-[#A14B92]/30 bg-[#F8EFF6] px-3 py-1.5 text-xs font-bold text-[#8A3D7D] hover:bg-[#F1DFEE]"
                                >
                                  <Video className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Meet</span>
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setSection('orientaciones');
                                  setOpenAppointmentId(a.id);
                                }}
                                className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-[#E2E7E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#513D49] hover:border-[#A14B92]"
                              >
                                <span>Ficha</span>
                                <ChevronRight className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </section>

                {/* ACCESOS DIRECTOS + ESTADO DEL SISTEMA */}
                <div className="space-y-5">
                  <section className="space-y-3 rounded-3xl border border-[#E2E7E7] bg-white p-6 shadow-xs">
                    <h2 className="font-title text-xl font-semibold text-[#513D49]">
                      Atajos de contenido
                    </h2>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'contenidos' as Section, label: 'Blog clínico', icon: FileText },
                        { id: 'recursos' as Section, label: 'Guías PDF', icon: FileText },
                        { id: 'faq' as Section, label: 'Preguntas FAQ', icon: HelpCircle },
                        { id: 'testimonios' as Section, label: 'Testimonios', icon: MessageCircle },
                      ].map(({ id, label, icon: ItemIcon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => navigateSection(id)}
                          className="flex items-center gap-2 rounded-xl border border-[#E2E7E7] bg-[#F6F8F8]/70 px-3 py-2.5 text-left text-xs font-semibold text-[#513D49] transition-colors hover:border-[#A14B92] hover:bg-[#F8EFF6]"
                        >
                          <ItemIcon className="h-3.5 w-3.5 shrink-0 text-[#A14B92]" aria-hidden="true" />
                          <span className="truncate">{label}</span>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-3 rounded-3xl border border-[#E2E7E7] bg-white p-6 shadow-xs">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-title text-xl font-semibold text-[#513D49]">
                        Estado del sistema
                      </h2>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${online ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
                        {online ? 'En línea' : 'Sin conexión'}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#5C4E57]">
                      {supabaseStatus.message}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E7E7] bg-[#F6F8F8] px-3.5 py-2.5 text-xs">
                      <span className="text-[#5C4E57]">
                        Tablas: <strong className="text-[#513D49]">{supabaseStatus.tablesReady ? 'Verificadas' : 'Pendientes'}</strong>
                      </span>
                      <Link
                        href="/api/health"
                        target="_blank"
                        className="inline-flex items-center gap-1 font-semibold text-[#8A3D7D] hover:underline"
                      >
                        <span>/api/health</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </section>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* SECCIÓN 2: ORIENTACIONES Y FICHAS DE PACIENTES                  */}
          {/* =============================================================== */}
          {section === 'orientaciones' && (
            <div data-tour="orientaciones-panel" className="space-y-6">
              {/* PESTAÑAS: POR ATENDER / HISTORIAL */}
              <div role="group" aria-label="Vista de la bandeja" className="inline-flex flex-wrap gap-1 rounded-2xl border border-[#E2E7E7] bg-white p-1">
                {([
                  ['activas', 'Por atender', activeCount],
                  ['historial', 'Historial', inbox.history.length],
                ] as const).map(([id, text, count]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={inboxView === id}
                    onClick={() => showInboxView(id)}
                    className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                      inboxView === id ? 'bg-[#A14B92] text-white shadow-sm' : 'text-[#513D49] hover:bg-[#F8EFF6]'
                    }`}
                  >
                    {text} ({count})
                  </button>
                ))}
              </div>

              {/* FILTROS Y BÚSQUEDA */}
              <div className="flex flex-wrap gap-3">
                <div className="relative min-w-0 flex-1 basis-56">
                  <Search className="absolute left-4 top-3.5 h-4 w-4 text-[#766C75]" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setHistoryLimit(HISTORY_PAGE_SIZE);
                    }}
                    aria-label="Buscar orientaciones por nombre, código o correo"
                    placeholder="Buscar por nombre, código de cita o correo..."
                    className="w-full rounded-2xl border border-[#B3BFBF] bg-white py-3 pl-11 pr-4 text-xs sm:text-sm outline-none focus:border-[#A14B92]"
                  />
                </div>

                {inboxView === 'historial' && (
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setHistoryLimit(HISTORY_PAGE_SIZE);
                    }}
                    aria-label="Filtrar el historial por estado"
                    className="rounded-2xl border border-[#B3BFBF] bg-white px-4 py-3 text-xs font-semibold text-[#513D49] outline-none"
                  >
                    <option value="todas">Todos los estados</option>
                    <option value="Realizada">Realizadas</option>
                    <option value="No asistió">No asistió</option>
                    <option value="Cancelada">Canceladas</option>
                  </select>
                )}
              </div>

              <p role="status" aria-live="polite" className="text-xs font-semibold text-[#8A3D7D] empty:hidden">{inboxMessage}</p>

              {clinicalUnavailable ? null : inboxView === 'activas' ? (
                <div className="space-y-8">
                  {query.trim() && inbox.history.length > 0 && (
                    <p className="text-xs text-[#766C75]">
                      También hay {inbox.history.length} coincidencia{inbox.history.length === 1 ? '' : 's'} en el{' '}
                      <button type="button" onClick={() => showInboxView('historial')} className="font-semibold text-[#A14B92] underline">
                        Historial
                      </button>
                      .
                    </p>
                  )}

                  {activeCount === 0 ? (
                    <div className="rounded-3xl border border-[#E2E7E7] bg-white p-12 text-center space-y-3">
                      <Users className="mx-auto h-10 w-10 text-[#B3BFBF]" />
                      <h3 className="font-title text-2xl font-semibold text-[#513D49]">
                        No se encontraron orientaciones por atender
                      </h3>
                      <p className="text-xs text-[#766C75]">
                        Las nuevas reservas aparecerán aquí. Las ya cerradas están en el Historial.
                      </p>
                    </div>
                  ) : (
                    <>
                      {inbox.pendingClose.length > 0 && (
                        <section aria-labelledby="bandeja-pendientes" className="space-y-4">
                          <h3 id="bandeja-pendientes" className="flex items-center gap-2 text-sm font-bold text-amber-800">
                            <Clock3 className="h-4 w-4" />
                            Pendientes de cerrar ({inbox.pendingClose.length})
                          </h3>
                          {inbox.pendingClose.map((app) => renderAppointmentCard(app, 'pendiente'))}
                        </section>
                      )}
                      <section aria-labelledby="bandeja-proximas" className="space-y-4">
                        <h3 id="bandeja-proximas" className="flex items-center gap-2 text-sm font-bold text-[#513D49]">
                          <CalendarDays className="h-4 w-4 text-[#A14B92]" />
                          Próximas ({inbox.upcoming.length})
                        </h3>
                        {inbox.upcoming.length === 0 ? (
                          <p className="text-xs text-[#766C75]">No hay orientaciones agendadas a futuro.</p>
                        ) : (
                          inbox.upcoming.map((app) => renderAppointmentCard(app, 'proxima'))
                        )}
                      </section>
                    </>
                  )}
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="rounded-3xl border border-[#E2E7E7] bg-white p-12 text-center space-y-3">
                  <Archive className="mx-auto h-10 w-10 text-[#B3BFBF]" />
                  <h3 className="font-title text-2xl font-semibold text-[#513D49]">
                    No hay orientaciones en el historial
                  </h3>
                  <p className="text-xs text-[#766C75]">
                    Prueba cambiando la búsqueda o el estado.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  <p className="text-xs text-[#766C75]">
                    Mostrando {visibleHistory.length} de {filteredHistory.length}, de la más reciente a la más antigua.
                  </p>
                  {groupByMonth(visibleHistory).map((group) => (
                    <section key={group.key} aria-labelledby={`historial-${group.key}`} className="space-y-4">
                      <h3 id={`historial-${group.key}`} className="text-sm font-bold text-[#513D49]">
                        {group.label} ({group.items.length})
                      </h3>
                      {group.items.map((app) => renderAppointmentCard(app, 'historial'))}
                    </section>
                  ))}
                  {visibleHistory.length < filteredHistory.length && (
                    <button
                      type="button"
                      onClick={() => setHistoryLimit((limit) => limit + HISTORY_PAGE_SIZE)}
                      className="btn-cado-secondary w-full rounded-xl px-4 py-2 text-xs font-semibold"
                    >
                      Mostrar {Math.min(HISTORY_PAGE_SIZE, filteredHistory.length - visibleHistory.length)} más
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* SECCIÓN 3: DISPONIBILIDAD HORARIA Y AGENDA                      */}
          {/* =============================================================== */}
          {section === 'disponibilidad' && (
            <fieldset disabled={agendaBusy} aria-busy={agendaBusy} className="space-y-8 min-w-0">
              <legend className="sr-only">Gestión de disponibilidad horaria</legend>
              <p role="status" aria-live="polite" className="text-sm font-semibold">{agendaMessage}</p>
              {/* BANNER EXPLICATIVO Y ACCIONES GLOBALES */}
              <div className="flex flex-col gap-4 rounded-3xl border border-[#A14B92]/30 bg-[#F8EFF6] p-6 text-xs text-[#513D49] sm:flex-row sm:items-center sm:justify-between shadow-sm">
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2 text-[#A14B92] font-bold text-sm">
                    <Clock3 className="h-4 w-4" />
                    <span>Control de Agenda Telemática · Calama</span>
                  </div>
                  <p className="leading-relaxed text-[#513D49]">
                    Configura los bloques vespertinos de 15 minutos (19:00 a 19:45 hrs) para las orientaciones virtuales. Los pacientes solo podrán elegir los bloques habilitados aquí.
                  </p>
                </div>

                <div data-tour="disponibilidad-actions" className="flex flex-wrap gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleGenerateWeek}
                    className="btn-cado-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-sm active:scale-[0.98]"
                  >
                    {agendaBusy && pendingAgendaAction === 'add'
                      ? <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />
                      : <Zap className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>
                      {agendaBusy && pendingAgendaAction === 'add'
                        ? 'Creando bloques…'
                        : 'Generar semana estándar (L–S 19:00–19:45)'}
                    </span>
                  </button>
                </div>
              </div>

              {/* PANELES DE ENTRADA Y BLOQUEO DE DÍAS */}
              <div data-tour="disponibilidad-manual" className="grid gap-6 xl:grid-cols-2">
                {/* AGREGAR BLOQUE ESPECÍFICO */}
                <section className="material-card-tonal rounded-3xl p-6 sm:p-7 space-y-4">
                  <div className="flex items-center gap-2.5">
                    <Plus className="h-5 w-5 text-[#A14B92]" />
                    <h2 className="font-title text-2xl font-semibold text-[#513D49]">
                      Añadir bloque específico
                    </h2>
                  </div>
                  <p className="text-xs text-[#766C75]">
                    Elige cualquier fecha y hora (en pasos de 5 minutos) para habilitarla inmediatamente en la web pública. Cada bloque dura 15 minutos y no puede cruzarse con otro.
                  </p>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <label className="text-xs font-semibold text-[#513D49] flex-1 min-w-[140px]">
                      Fecha
                      <input
                        type="date"
                        min={today}
                        max={maxSlotDate}
                        value={newSlotDate}
                        onChange={(e) => setNewSlotDate(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#B3BFBF] bg-white px-3 py-2 text-xs font-normal outline-none focus:border-[#A14B92]"
                      />
                    </label>

                    <label className="text-xs font-semibold text-[#513D49] flex-1 min-w-[110px]">
                      Hora (cualquier hora · 15 min)
                      <input
                        type="time"
                        step={300}
                        value={newSlot}
                        onChange={(e) => setNewSlot(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#B3BFBF] bg-white px-3 py-2 text-xs font-normal outline-none focus:border-[#A14B92]"
                      />
                    </label>

                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={handleEnableSlot}
                        className="btn-cado-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold shadow-sm"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Habilitar</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E2E7E7]">
                    <button
                      type="button"
                      onClick={handleGenerateCalamaEveningSlots}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A14B92] hover:underline"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Rellenar automáticamente 19:00, 19:15, 19:30 y 19:45 para {newSlotDate}</span>
                    </button>
                  </div>
                </section>

                {/* FECHAS BLOQUEADAS */}
                <section className="material-card-tonal rounded-3xl p-6 sm:p-7 space-y-4">
                  <div className="flex items-center gap-2.5">
                    <CalendarDays className="h-5 w-5 text-[#A14B92]" />
                    <h2 className="font-title text-2xl font-semibold text-[#513D49]">
                      Bloquear día completo
                    </h2>
                  </div>
                  <p className="text-xs text-[#766C75]">
                    Marca días de descanso, cirugías o feriados donde no se ofrecerá teleorientación.
                  </p>

                  <div className="flex gap-2 pt-1">
                    <input
                      type="date"
                      aria-label="Fecha que deseas bloquear"
                      min={today}
                      value={newBlockedDate}
                      onChange={(e) => setNewBlockedDate(e.target.value)}
                      className="flex-1 rounded-xl border border-[#B3BFBF] bg-white px-3 py-2 text-xs outline-none focus:border-[#A14B92]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (newBlockedDate) {
                          if (await saveAgenda([newBlockedDate], addBlockedDate)) setNewBlockedDate('');
                        }
                      }}
                      className="btn-cado-secondary rounded-xl px-4 py-2 text-xs font-semibold hover:border-red-300"
                    >
                      Bloquear fecha
                    </button>
                  </div>

                  <div className="pt-1 text-xs">
                    <span className="font-semibold text-[#766C75]">
                      Días bloqueados ({blockedDates.length}):
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {blockedDates.length === 0 ? (
                        <span className="text-[#766C75] text-[11px]">No hay fechas bloqueadas.</span>
                      ) : (
                        blockedDates.map((date) => (
                          <span
                            key={date}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-800"
                          >
                            <span>{date}</span>
                            <button
                              type="button"
                              onClick={() => saveAgenda([date], removeBlockedDate)}
                              className="text-red-500 hover:text-red-800 font-black ml-0.5"
                              title="Desbloquear"
                              aria-label={`Desbloquear ${date}`}
                            >
                              ×
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </section>
              </div>

              {/* =========================================================== */}
              {/* TABLERO DE DISPONIBILIDAD ACTIVA AGRUPADO POR FECHA         */}
              {/* =========================================================== */}
              <section className="material-card-tonal rounded-3xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E2E7E7] pb-5">
                  <div className="space-y-1">
                    <h2 className="font-title text-2xl font-semibold text-[#513D49]">
                      Tablero de Disponibilidad Activa
                    </h2>
                    <p className="text-xs text-[#766C75]">
                      Visualiza tus bloques abiertos para pacientes y las citas confirmadas día por día.
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-2 sm:items-end">
                  {/* FILTROS DE VISTA */}
                  <div className="flex flex-wrap items-center gap-2 bg-[#F6F8F8] p-1 rounded-2xl border border-[#E2E7E7] text-xs">
                    <button
                      type="button"
                      onClick={() => setScheduleViewFilter('proximos')}
                      className={`px-3 py-1.5 rounded-xl font-semibold transition ${
                        scheduleViewFilter === 'proximos'
                          ? 'bg-white text-[#A14B92] shadow-sm'
                          : 'text-[#766C75] hover:text-[#513D49]'
                      }`}
                    >
                      Próximos días ({upcomingDaysCount})
                    </button>

                    <button
                      type="button"
                      onClick={() => setScheduleViewFilter('con_citas')}
                      className={`px-3 py-1.5 rounded-xl font-semibold transition ${
                        scheduleViewFilter === 'con_citas'
                          ? 'bg-white text-[#A14B92] shadow-sm'
                          : 'text-[#766C75] hover:text-[#513D49]'
                      }`}
                    >
                      Con citas reservadas
                    </button>

                    <button
                      type="button"
                      onClick={() => setScheduleViewFilter('todos')}
                      className={`px-3 py-1.5 rounded-xl font-semibold transition ${
                        scheduleViewFilter === 'todos'
                          ? 'bg-white text-[#A14B92] shadow-sm'
                          : 'text-[#766C75] hover:text-[#513D49]'
                      }`}
                    >
                      Todos
                    </button>
                  </div>

                  {/* ORDEN DE LOS BLOQUES DENTRO DE CADA DÍA */}
                  <div role="group" aria-label="Ordenar bloques" className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-[#766C75]">Ordenar:</span>
                    {([
                      ['hora', 'Por hora'],
                      ['reservadas', 'Reservadas primero'],
                    ] as const).map(([value, text]) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={blockOrder === value}
                        onClick={() => setBlockOrder(value)}
                        className={`rounded-full border px-2.5 py-1 font-semibold transition ${
                          blockOrder === value
                            ? 'border-[#A14B92] bg-[#A14B92] text-white'
                            : 'border-[#E2E7E7] bg-white text-[#766C75] hover:text-[#513D49]'
                        }`}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                  </div>
                </div>

                {/* LISTADO DE TARJETAS DE DÍA */}
                {scheduleByDate.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#B3BFBF] bg-[#F6F8F8] p-10 text-center space-y-3">
                    <Clock3 className="mx-auto h-8 w-8 text-[#B3BFBF]" />
                    <h3 className="font-semibold text-base text-[#513D49]">
                      No hay bloques configurados para este filtro
                    </h3>
                    <p className="text-xs text-[#766C75] max-w-md mx-auto">
                      Puedes generar automáticamente los bloques vespertinos de la semana o agregar uno manualmente arriba.
                    </p>
                    <button
                      type="button"
                      onClick={handleGenerateWeek}
                      className="btn-cado-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm"
                    >
                      {agendaBusy && pendingAgendaAction === 'add'
                        ? <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />
                        : <Zap className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span>
                        {agendaBusy && pendingAgendaAction === 'add'
                          ? 'Creando bloques…'
                          : 'Generar semana vespertina estándar'}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {scheduleByDate.map((dayItem) => {
                      const relativeLabel = getRelativeDateLabel(dayItem.date);
                      return (
                        <div
                          key={dayItem.date}
                          className={`rounded-2xl border p-5 transition ${
                            dayItem.isBlocked
                              ? 'border-red-200 bg-red-50/40'
                              : dayItem.date === today
                              ? 'border-[#A14B92]/40 bg-[#F8EFF6]/30 shadow-sm'
                              : 'border-[#E2E7E7] bg-white'
                          }`}
                        >
                          {/* CABECERA DEL DÍA */}
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E7E7] pb-3.5">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A14B92]/10 text-[#A14B92]">
                                <Calendar className="h-4 w-4" />
                              </span>
                              <div>
                                <div className="flex items-center gap-2">
                                  <strong className="text-sm font-semibold text-[#513D49]">
                                    {formatFullDate(dayItem.date)}
                                  </strong>
                                  {relativeLabel && (
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                        relativeLabel === 'Hoy'
                                          ? 'bg-[#A14B92] text-white'
                                          : relativeLabel === 'Mañana'
                                          ? 'bg-purple-100 text-[#A14B92]'
                                          : 'bg-gray-100 text-[#766C75]'
                                      }`}
                                    >
                                      {relativeLabel}
                                    </span>
                                  )}
                                  {dayItem.isBlocked && (
                                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                                      🔒 Día bloqueado
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] text-[#766C75]">
                                  {dayItem.date}
                                </span>
                              </div>
                            </div>

                            {/* INSIGNIAS DE CONTEO Y ACCIONES RÁPIDAS DEL DÍA */}
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-[#A14B92]">
                                {dayItem.freeTimes.length} libres
                              </span>

                              {dayItem.bookedApps.length > 0 && (
                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                                  {dayItem.bookedApps.length} reservadas
                                </span>
                              )}

                              {/* BOTÓN AGREGAR 4 BLOQUES ESTÁNDAR AL DÍA */}
                              {dayItem.freeTimes.length < 4 && !dayItem.isBlocked && (
                                <button
                                  type="button"
                                  onClick={() => handleAddStandardSlotsForDate(dayItem.date)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-[#B3BFBF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#513D49] hover:border-[#A14B92] hover:text-[#A14B92] transition"
                                >
                                  <Plus className="h-3 w-3" />
                                  <span>+ 4 Bloques estándar</span>
                                </button>
                              )}

                              {/* BOTÓN QUITAR TODOS LOS LIBRES DE ESTE DÍA */}
                              {dayItem.freeTimes.length > 0 && (() => {
                                const clearingDay =
                                  pendingAgendaAction === 'remove' &&
                                  dayItem.freeTimes.some((t) =>
                                    pendingAgendaSlots.includes(`${dayItem.date}|${t}`),
                                  );
                                return (
                                  <button
                                    type="button"
                                    onClick={() => handleClearDateSlots(dayItem.date)}
                                    aria-busy={clearingDay}
                                    className="inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 transition disabled:cursor-wait"
                                    title="Quitar todos los bloques disponibles de esta fecha"
                                  >
                                    {clearingDay
                                      ? <Loader2 className="h-3 w-3 motion-safe:animate-spin" aria-hidden="true" />
                                      : <Trash2 className="h-3 w-3" />}
                                    <span>{clearingDay ? 'Quitando…' : 'Quitar libres'}</span>
                                  </button>
                                );
                              })()}
                            </div>
                          </div>

                          {/* LISTA DE BLOQUES DEL DÍA (CITAS + DISPONIBLES) */}
                          <div className="pt-3.5">
                            {dayItem.totalItems === 0 ? (
                              <p className="text-xs text-[#766C75] italic">
                                No hay horarios configurados para este día.
                              </p>
                            ) : (
                              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                                {/* CITAS Y BLOQUES LIBRES, ORDENADOS SEGÚN EL BOTÓN "ORDENAR" */}
                                {[
                                  ...dayItem.bookedApps.map((bookedApp) => ({ kind: 'cita' as const, time: bookedApp.time, bookedApp })),
                                  ...dayItem.freeTimes.map((timeStr) => ({ kind: 'libre' as const, time: timeStr, timeStr })),
                                ]
                                  .sort((a, b) =>
                                    blockOrder === 'reservadas' && a.kind !== b.kind
                                      ? (a.kind === 'cita' ? -1 : 1)
                                      : a.time.localeCompare(b.time) || (a.kind === 'cita' ? -1 : 1),
                                  )
                                  .map((item) => {
                                    if (item.kind === 'cita') {
                                      const { bookedApp } = item;
                                      return (
                                        <div
                                          key={`cita-${bookedApp.id}`}
                                          className="flex flex-col justify-between rounded-xl border border-emerald-300 bg-emerald-50/80 p-3 shadow-sm space-y-2"
                                        >
                                          <div className="flex items-center justify-between">
                                            <span className="font-mono text-xs font-bold text-emerald-900">
                                              🕒 {bookedApp.time} hrs
                                            </span>
                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                                              ● Cita
                                            </span>
                                          </div>
                                          <div>
                                            <strong className="block text-xs font-semibold text-emerald-950 truncate">
                                              {bookedApp.patientName}
                                            </strong>
                                            <span className="text-[10px] text-emerald-800">
                                              {bookedApp.comfortProfile.tes
                                                ? (bookedApp.comfortProfile.tes.music || 'Sin preferencia musical')
                                                : <>{bookedApp.comfortProfile.soundPreference === 'silencio'
                                                ? 'Silencio'
                                                : 'Música'} · {bookedApp.comfortProfile.jawBreaks ? 'Pausas 5m' : 'Sin pausas'}</>}
                                            </span>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => setOpenAppointmentId(bookedApp.id)}
                                            className="text-left text-[11px] font-bold text-[#A14B92] hover:underline pt-1 border-t border-emerald-200"
                                          >
                                            Ver Ficha Clínica →
                                          </button>
                                        </div>
                                      );
                                    }
                                    const { timeStr } = item;
                                    const removing =
                                      pendingAgendaAction === 'remove' &&
                                      pendingAgendaSlots.includes(`${dayItem.date}|${timeStr}`);
                                    return (
                                      <div
                                        key={`libre-${timeStr}`}
                                        aria-busy={removing}
                                        className={`group flex flex-col justify-between rounded-xl border p-3 transition duration-300 space-y-2 ${
                                          removing
                                            ? 'border-red-200 bg-red-50/40 cursor-wait'
                                            : 'border-[#E2E7E7] bg-white hover:border-[#A14B92] hover:shadow-sm'
                                        }`}
                                      >
                                        <div
                                          className={`space-y-2 transition duration-300 ${
                                            removing ? 'opacity-60 blur-[1px] motion-safe:animate-pulse' : ''
                                          }`}
                                        >
                                        <div className="flex items-center justify-between">
                                          <span className="font-mono text-xs font-bold text-[#513D49]">
                                            🕒 {timeStr} hrs
                                          </span>
                                          <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-[#A14B92] border border-purple-200">
                                            Disponible
                                          </span>
                                        </div>
                                        <span className="block text-[11px] text-[#766C75]">
                                          Orientación virtual (15 min)
                                        </span>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            saveAgenda([`${dayItem.date}|${timeStr}`], undefined, 'remove')
                                          }
                                          className={`inline-flex items-center gap-1 text-[11px] font-semibold pt-1 border-t border-gray-100 ${
                                            removing
                                              ? 'text-red-700 cursor-wait'
                                              : 'text-red-600 hover:text-red-800 hover:underline'
                                          }`}
                                        >
                                          {removing ? (
                                            <>
                                              <Loader2 className="h-3 w-3 motion-safe:animate-spin" aria-hidden="true" />
                                              <span>Quitando bloque…</span>
                                            </>
                                          ) : (
                                            <>
                                              <span>Quitar este bloque</span>
                                              <span aria-hidden="true">×</span>
                                            </>
                                          )}
                                        </button>
                                      </div>
                                    );
                                  })}
                              </div>
                            )}

                            {/* AGREGAR UN BLOQUE MANUAL A CUALQUIER HORA DE ESTE DÍA */}
                            {(() => {
                              const typedTime = slotTimeInputByDate[dayItem.date] || '';
                              const adding =
                                pendingAgendaAction === 'add' &&
                                Boolean(typedTime) &&
                                pendingAgendaSlots.includes(`${dayItem.date}|${typedTime}`);
                              const inputId = `hora-manual-${dayItem.date}`;
                              const errorId = `error-hora-${dayItem.date}`;
                              const error = slotErrorByDate[dayItem.date];
                              return (
                                <div className="mt-3 pt-2 border-t border-[#E2E7E7]/60 text-xs">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <label htmlFor={inputId} className="w-full text-[#766C75] text-[11px] sm:w-auto">
                                      Agregar hora manual (bloque de 15 min):
                                    </label>
                                    <input
                                      id={inputId}
                                      type="time"
                                      step={300}
                                      aria-label="Hora personalizada"
                                      aria-invalid={Boolean(error)}
                                      aria-describedby={error ? errorId : undefined}
                                      value={typedTime}
                                      onChange={(e) => {
                                        setSlotTimeInputByDate((prev) => ({
                                          ...prev,
                                          [dayItem.date]: e.target.value,
                                        }));
                                        setSlotErrorByDate((prev) => ({ ...prev, [dayItem.date]: '' }));
                                      }}
                                      className={`min-w-0 flex-1 rounded-lg border bg-white px-2 py-1 text-xs sm:flex-none ${
                                        error ? 'border-red-400' : 'border-[#B3BFBF]'
                                      }`}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleAddCustomSlotToDate(dayItem.date)}
                                      aria-busy={adding}
                                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-[#513D49] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#3E2D37] disabled:cursor-wait disabled:opacity-80"
                                    >
                                      {adding
                                        ? <Loader2 className="h-3 w-3 motion-safe:animate-spin" aria-hidden="true" />
                                        : <Plus className="h-3 w-3" />}
                                      <span>{adding ? 'Agregando…' : 'Agregar'}</span>
                                    </button>
                                  </div>
                                  {error && (
                                    <p id={errorId} role="alert" className="mt-1.5 text-[11px] font-semibold text-red-700">
                                      {error}
                                    </p>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </fieldset>
          )}

          {/* =============================================================== */}
          {/* SECCIÓN 4: DERIVACIONES A DENTALINK                             */}
          {/* =============================================================== */}
          {section === 'derivaciones' && (
            <div data-tour="section-stage">
              <DerivacionesSection derived={derived} clinicalUnavailable={clinicalUnavailable} />
            </div>
          )}

          {/* =============================================================== */}
          {/* SECCIÓN 5: GESTOR DE CONTENIDOS DEL BLOG                        */}
          {/* =============================================================== */}
          {section === 'testimonios' && (
            <div data-tour="section-stage">
              <TestimonialManager key={doctorUser?.id} />
            </div>
          )}
          {section === 'faq' && (
            <div data-tour="section-stage">
              <FaqManager doctorId={doctorUser?.id} />
            </div>
          )}
          {section === 'recursos' && (
            <section data-tour="section-stage" className="material-card-tonal rounded-3xl p-6 sm:p-8">
              <GuideLibrary admin doctorId={doctorUser?.id} />
            </section>
          )}
          {section === 'contenidos' && (
            <div className="grid gap-8 xl:grid-cols-[1.3fr_1fr]">
              {/* FORMULARIO EDITAR / CREAR */}
              <form
                data-tour="blog-editor"
                noValidate
                onSubmit={handleSavePost}
                className="material-card-tonal rounded-3xl p-6 sm:p-8 space-y-5"
              >
                <div>
                  <h2 className="font-title text-2xl font-semibold text-[#513D49]">
                    {editingPostId ? 'Editar artículo' : 'Redactar nuevo artículo'}
                  </h2>
                  <p className="text-xs text-[#766C75]">
                    Guarda un borrador, revisa su vista previa y publícalo cuando esté listo. Mientras escribes se guarda automáticamente una copia local en este navegador.
                  </p>
                  {blogAutosavedAt && hasUnsavedChanges && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8A3D7D]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#A14B92]" aria-hidden="true" />
                      Borrador autoguardado localmente · {formatAutosaveTime(blogAutosavedAt)}
                    </p>
                  )}
                </div>

                {autosavedBlogDraft && !hasUnsavedChanges && (
                  <aside aria-label="Borrador autoguardado de artículo" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D3E2] bg-[#F8EFF6] px-4 py-3 text-xs text-[#513D49]">
                    <p>
                      <strong className="text-[#8A3D7D]">Borrador autoguardado:</strong> «{autosavedBlogDraft.title.trim() || 'Artículo sin título'}» · {formatAutosaveTime(autosavedBlogDraft.savedAt)}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={postBusy}
                        onClick={restoreAutosavedBlogDraft}
                        className="btn-cado-primary rounded-xl px-3 py-1.5 text-xs font-semibold"
                      >
                        Recuperar borrador
                      </button>
                      <button
                        type="button"
                        disabled={postBusy}
                        onClick={() => { clearAutosaveDraft(doctorUser?.id, 'blog'); setAutosavedBlogDraft(null); setBlogAutosavedAt(''); }}
                        className="btn-cado-secondary rounded-xl px-3 py-1.5 text-xs font-semibold"
                      >
                        Descartar
                      </button>
                    </div>
                  </aside>
                )}

                <fieldset disabled={postBusy} className="space-y-4">
                <label className="block text-xs font-semibold text-[#513D49]">
                  Título del artículo
                  <input
                    type="text"
                    maxLength={180}
                    value={postTitle}
                    aria-invalid={Boolean(postFieldErrors.title) || undefined}
                    onChange={(e) => { setPostTitle(e.target.value); setPostFieldErrors((prev) => ({ ...prev, title: undefined })); setPostDirty(true); }}
                    placeholder="Ej: Cómo prepararse para una consulta sin dolor en Calama"
                    className={`mt-1.5 w-full rounded-2xl border bg-white p-3 text-sm outline-none focus:border-[#A14B92] ${postFieldErrors.title ? 'border-red-500' : 'border-[#B3BFBF]'}`}
                  />
                  {postFieldErrors.title && <span role="alert" className="mt-1 block text-[11px] font-medium text-red-700">{postFieldErrors.title}</span>}
                </label>

                <label className="block text-xs font-semibold text-[#513D49]">URL del artículo (slug)
                  <input value={postSlug} aria-invalid={Boolean(postFieldErrors.slug) || undefined} onChange={(event) => { setPostSlug(event.target.value); setPostFieldErrors((prev) => ({ ...prev, slug: undefined })); setPostDirty(true); }} maxLength={160} placeholder="Se genera a partir del título si lo dejas vacío" className={`mt-1.5 w-full rounded-2xl border bg-white p-3 text-sm outline-none focus:border-[#A14B92] ${postFieldErrors.slug ? 'border-red-500' : 'border-[#B3BFBF]'}`} />
                  {postFieldErrors.slug && <span role="alert" className="mt-1 block text-[11px] font-medium text-red-700">{postFieldErrors.slug}</span>}
                </label>
                <label className="block text-xs font-semibold text-[#513D49]">
                  Categoría
                  <select
                    value={postCategory}
                    onChange={(e) => { setPostCategory(e.target.value as BlogPost['category']); setPostDirty(true); }}
                    className="mt-1.5 w-full rounded-2xl border border-[#B3BFBF] bg-white p-3 text-sm font-semibold text-[#513D49] outline-none"
                  >
                    <option value="Miedo Dental">Miedo Dental</option>
                    <option value="Cuidados">Cuidados</option>
                    <option value="Bruxismo">Bruxismo</option>
                    <option value="Urgencias">Urgencias</option>
                  </select>
                </label>

                <label className="block text-xs font-semibold text-[#513D49]">
                  Resumen breve (Excerpt)
                  <textarea
                    rows={2}
                    value={postExcerpt}
                    onChange={(e) => { setPostExcerpt(e.target.value); setPostDirty(true); }}
                    placeholder="Breve descripción que se mostrará en la tarjeta del blog..."
                    className="mt-1.5 w-full rounded-2xl border border-[#B3BFBF] bg-white p-3 text-xs outline-none focus:border-[#A14B92]"
                  />
                </label>

                <div className="space-y-2 rounded-2xl border border-[#E2E7E7] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#513D49]">
                      Imagen de portada (PNG, JPG, WebP, AVIF, GIF o TIFF · máx. 5 MB · compresión automática WebP)
                    </p>
                    {postCoverImage && (
                      <button
                        type="button"
                        onClick={() => { setPostCoverImage(''); setPostCoverAlt(''); setCoverFeedback(''); setCoverError(''); setPostDirty(true); }}
                        className="text-[11px] font-semibold text-red-600 hover:underline"
                      >
                        Quitar portada
                      </button>
                    )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label
                      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E5D3E2] bg-[#F8EFF6] px-3.5 py-2 text-xs font-semibold text-[#8A3D7D] transition hover:border-[#A14B92]/50 hover:bg-[#F1DFEE] ${
                        postBusy || coverBusy ? 'pointer-events-none opacity-60' : ''
                      }`}
                    >
                      <input
                        type="file"
                        accept={ACCEPTED_IMAGE_MIME}
                        disabled={postBusy || coverBusy}
                        aria-label="Subir imagen de portada del artículo"
                        onChange={(e) => {
                          const selectedFile = e.target.files?.[0];
                          e.target.value = '';
                          void handleUploadCoverImage(selectedFile);
                        }}
                        className="sr-only"
                      />
                      <span>{coverBusy ? 'Comprimiendo portada…' : postCoverImage ? 'Cambiar imagen de portada' : 'Seleccionar imagen de portada'}</span>
                    </label>
                    <input
                      type="text"
                      value={postCoverAlt}
                      onChange={(e) => { setPostCoverAlt(e.target.value); setPostDirty(true); }}
                      maxLength={240}
                      placeholder="Texto alternativo de la portada (SEO/accesibilidad)"
                      className="w-full rounded-xl border border-[#B3BFBF] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#A14B92]"
                    />
                  </div>
                  {coverFeedback && <p role="status" className="text-[11px] font-medium text-emerald-800">{coverFeedback}</p>}
                  {coverError && <p role="alert" className="text-[11px] font-medium text-red-700">{coverError}</p>}
                  {postCoverImage && (
                    <img
                      src={postCoverImage}
                      alt={postCoverAlt || postTitle || 'Vista previa de portada'}
                      width={640}
                      height={360}
                      className="mt-2 max-h-48 w-full rounded-xl border border-[#E2E7E7] object-cover"
                    />
                  )}
                </div>

                <div className="space-y-2">
                  <p id="article-content-label" className="text-xs font-semibold text-[#513D49]">Cuerpo del artículo</p>
                  <RichTextEditor value={postContent} onChange={(value) => { setPostContent(value); setPostFieldErrors((prev) => ({ ...prev, content: undefined })); setPostDirty(true); }} disabled={postBusy} />
                  {postFieldErrors.content && <p role="alert" className="text-[11px] font-medium text-red-700">{postFieldErrors.content}</p>}
                </div>
                <p role="status" aria-live="polite" className="text-sm text-[#665D66]">{postMessage}</p>
                {offlineChanges.article && <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span>Borrador local: {offlineChanges.article.title || 'Sin título'}</span>
                  <button type="button" disabled={postBusy} className="btn-cado-secondary px-3 text-xs"
                    onClick={() => restoreLocalArticle()}>Recuperar borrador</button>
                  {offlineChanges.article.id && <button type="button" disabled={postBusy} className="btn-cado-secondary px-3 text-xs"
                    onClick={() => restoreLocalArticle(true)}>Recuperar como nuevo</button>}
                  <button type="button" disabled={postBusy} className="btn-cado-secondary px-3 text-xs"
                    onClick={() => {
                      setConfirmDialog({
                        title: 'Eliminar borrador local',
                        message: '¿Quieres eliminar el borrador guardado en este dispositivo?',
                        confirmLabel: 'Eliminar borrador',
                        tone: 'danger',
                        onConfirm: () => {
                          if (keepOffline(current => ({ ...current, article: undefined }))) {
                            if (restoredArticle) setPostDirty(true);
                            setPostMessage('Borrador local eliminado.');
                          }
                        },
                      });
                    }}>Eliminar borrador local</button>
                </div>}
                <div className="flex flex-wrap justify-end gap-3 pt-2">
                  {hasUnsavedChanges && <button type="button" disabled={postBusy} className="btn-cado-secondary px-4 text-xs"
                    onClick={saveLocalArticle}>Guardar en este dispositivo</button>}
                  <button type="button" disabled={postBusy || !postTitle.trim()} onClick={() => setPreviewPost({ id: editingPostId || 'preview', title: postTitle, slug: postSlug, category: postCategory, excerpt: postExcerpt, content: postContent, coverImage: postCoverImage || undefined, coverAlt: postCoverAlt.trim() || undefined, author: doctorUser?.nombre || '', readTime: '', date: '', published: false })} className="btn-cado-secondary rounded-xl px-4 py-2.5 text-xs font-semibold disabled:opacity-60">Previsualizar cambios</button>
                  {(editingPostId || hasUnsavedChanges) && (
                    <button
                      type="button"
                      onClick={() => requestDiscard()}
                      disabled={postBusy}
                      className="btn-cado-secondary rounded-xl px-4 py-2.5 text-xs font-semibold"
                    >
                      Descartar cambios
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={postBusy || coverBusy}
                    className="btn-cado-primary rounded-xl px-6 py-2.5 text-xs font-semibold shadow-md disabled:opacity-60"
                  >
                    {coverBusy ? 'Subiendo portada…' : postBusy ? 'Guardando…' : !online ? 'Guardar borrador en este dispositivo' : editingPostId ? 'Guardar cambios' : 'Crear artículo borrador'}
                  </button>
                </div>
                </fieldset>
              </form>

              {/* LISTA DE ARTÍCULOS */}
              <section className="material-card-tonal rounded-3xl p-6 sm:p-8 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-title text-2xl font-semibold text-[#513D49]">
                    Artículos registrados
                  </h2>
                  <span className="rounded-full bg-[#A14B92]/10 px-3 py-1 text-xs font-bold text-[#A14B92]">
                    {blogPosts.length}
                  </span>
                </div>

                <ListSearch value={postQuery} onChange={(value) => { setPostQuery(value); postPager.reset(); }}
                  label="Buscar artículos registrados" placeholder="Buscar por título o categoría…" />
                <div role="group" aria-label="Filtrar artículos por estado" className="flex flex-wrap gap-1.5">
                  {([['todos', 'Todos'], ['publicados', 'Publicados'], ['borradores', 'Borradores']] as const).map(([id, text]) => (
                    <button key={id} type="button" aria-pressed={postFilter === id}
                      onClick={() => { setPostFilter(id); postPager.reset(); }}
                      className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                        postFilter === id ? 'bg-[#A14B92] text-white' : 'border border-[#E2E7E7] bg-white text-[#513D49]'
                      }`}>
                      {text}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {filteredPosts.length === 0 && (
                    <p className="rounded-2xl border border-[#E2E7E7] bg-white p-6 text-center text-xs text-[#766C75]">No hay artículos que coincidan.</p>
                  )}
                  {postPager.visible.map((post) => (
                    <article
                      key={post.id}
                      className="rounded-2xl border border-[#E2E7E7] bg-white p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#A14B92]">
                          {post.category}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            post.published
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {post.published ? 'Publicado' : 'Borrador'}
                        </span>
                      </div>

                      <h3 className="font-semibold text-sm text-[#513D49]">{post.title}</h3>

                      <div className="flex flex-wrap items-center gap-3 pt-2 text-xs">
                        <button
                          type="button"
                          disabled={postBusy}
                          onClick={() => setPreviewPost(post)}
                          className="font-semibold text-[#8A3D7D] hover:underline"
                        >
                          Vista previa
                        </button>
                        <button
                          type="button"
                          disabled={postBusy}
                          onClick={() => editPost(post)}
                          className="font-semibold text-[#513D49] hover:underline"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          disabled={postBusy}
                          onClick={() =>
                            mutatePost(() => updateBlogPost(post.id, { published: !post.published }))
                          }
                          className="font-semibold text-[#A14B92] hover:underline"
                        >
                          {post.published ? 'Despublicar' : 'Publicar'}
                        </button>
                        <button
                          type="button"
                          disabled={postBusy}
                          onClick={() => {
                            setDeleteError('');
                            setPostToDelete(post);
                          }}
                          className="ml-auto font-semibold text-red-600 hover:underline"
                        >
                          Eliminar
                        </button>
                      </div>
                    </article>
                  ))}
                  <ListPagerFooter shown={postPager.visible.length} total={postPager.total} remaining={postPager.remaining}
                    pageSize={postPager.pageSize} onMore={postPager.showMore} noun="artículos" />
                </div>
              </section>
            </div>
          )}

          {/* =============================================================== */}
          {/* SECCIÓN 6: INTEGRACIONES Y SERVICIOS BACKEND                    */}
          {/* =============================================================== */}
          {section === 'integraciones' && (
            <div data-tour="section-stage">
              <IntegracionesSection
                supabaseStatus={supabaseStatus}
                online={online}
                doctorUser={doctorUser}
                googleDoctor={googleDoctor}
                onNotify={setGoogleNotification}
                onDisconnect={handleDisconnectGoogle}
              />
            </div>
          )}
        </div>
      </div>

      {/* =================================================================== */}
      {/* MODAL: FICHA CLÍNICA DE CONFORT Y CUESTIONARIO                     */}
      {/* =================================================================== */}
      {openAppointmentId &&
        (() => {
          const app = appointments.find((item) => item.id === openAppointmentId);
          return app ? (
            <AppointmentDetailModal
              appointment={app}
              doctorUser={doctorUser}
              onClose={() => setOpenAppointmentId(null)}
            />
          ) : null;
        })()}

      {/* =================================================================== */}
      {/* MODALES: VISTA PREVIA Y ELIMINACIÓN DEL ARTÍCULO                   */}
      {/* =================================================================== */}
      {previewPost && <ArticlePreviewModal post={previewPost} onClose={() => setPreviewPost(null)} />}
      {postToDelete && (
        <DeleteArticleModal
          post={postToDelete}
          busy={postBusy}
          error={deleteError}
          onClose={() => { if (!postSaving.current) setPostToDelete(null); }}
          onConfirm={() => void confirmDeletePost()}
        />
      )}
      {confirmDialog && (
        <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
      )}
      {tourOpen && (
        <AdminTour
          open={tourOpen}
          onClose={handleCloseTour}
          onNavigateSection={handleTourNavigate}
          doctorName={doctorUser?.nombre}
        />
      )}
    </div>
  );
}
