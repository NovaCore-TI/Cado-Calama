'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react';
import Image from 'next/image';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Pencil,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { CLINIC } from '@/lib/clinic';
import { googleReviewUrl, MAX_TESTIMONIAL_BYTES, type Testimonial } from '@/lib/testimonials';
import { formatBytes } from '@/lib/blog-images';
import { prepareImageForUpload } from '@/lib/client-image-prep';
import { matchesSearchTerms } from '@/lib/text-search';
import {
  clearAutosaveDraft,
  formatAutosaveTime,
  readAutosaveDraft,
  writeAutosaveDraft,
  type TestimonialAutosaveDraft,
} from '@/lib/admin-autosave';
import { useLiveUpdates } from '@/hooks/useLiveUpdates';
import { useCado } from '@/context/CadoContext';
import { Modal } from './Modal';
import { ListSearch } from './admin/ListPager';

const ACCEPTED_MIME = 'image/png,image/jpeg,image/webp,image/avif,image/gif,image/tiff';

export default function TestimonialManager() {
  const { doctorUser } = useCado();
  const doctorId = doctorUser?.id;

  const [items, setItems] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Formulario de nuevo testimonio (controlado para autoguardado y drag & drop)
  const [titulo, setTitulo] = useState('');
  const [texto, setTexto] = useState('');
  const [sourceUrl, setSourceUrl] = useState<string>(CLINIC.mapsUrl);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [autosavedAt, setAutosavedAt] = useState('');
  const [savedDraft, setSavedDraft] = useState<TestimonialAutosaveDraft | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    titulo?: string;
    imagen?: string;
    texto_alternativo?: string;
    source_url?: string;
  }>({});

  // Filtro y búsqueda de la galería
  const [filterStatus, setFilterStatus] = useState<'todos' | 'publicados' | 'borradores'>('todos');
  const [query, setQuery] = useState('');

  // Edición rápida de un testimonio existente (sin re-subir imagen)
  const [editingItem, setEditingItem] = useState<Testimonial | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editText, setEditText] = useState('');
  const [editSource, setEditSource] = useState('');
  const [editError, setEditError] = useState('');

  const [pendingDelete, setPendingDelete] = useState<Testimonial | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadSequence = useRef(0);

  const load = useCallback(async (signal?: AbortSignal) => {
    const request = ++loadSequence.current;
    const response = await fetch('/api/testimonios?admin=1', { cache: 'no-store', signal });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'No se pudieron cargar los testimonios.');
    if (signal?.aborted || request !== loadSequence.current) return;
    setItems(result.data || []);
    setLoadError('');
    setLoading(false);
  }, []);

  useLiveUpdates(
    { scope: 'doctor', doctorId: doctorUser?.id, authUserId: doctorUser?.auth_user_id, resources: ['testimonials'], skipInitialConnect: true },
    async () => {
      try {
        await load();
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : 'No se pudo actualizar.');
      }
    },
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal).catch(error => {
      if (!controller.signal.aborted) {
        setLoadError(error instanceof Error ? error.message : 'No se pudo cargar.');
        setLoading(false);
      }
    });
    return () => controller.abort();
  }, [load]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  // Autoguardado local de textos del formulario
  useEffect(() => {
    setSavedDraft(readAutosaveDraft(doctorId, 'testimonial'));
  }, [doctorId]);

  const hasText = Boolean(titulo.trim() || texto.trim());
  const draftRef = useRef({ titulo, texto, sourceUrl, dirty, hasText });
  draftRef.current = { titulo, texto, sourceUrl, dirty, hasText };

  const persistDraftNow = useCallback(() => {
    const cur = draftRef.current;
    if (!cur.dirty || !cur.hasText) return;
    const saved = writeAutosaveDraft(doctorId, 'testimonial', {
      titulo: cur.titulo,
      texto_alternativo: cur.texto,
      source_url: cur.sourceUrl,
    });
    if (saved) {
      setAutosavedAt(saved.savedAt);
      setSavedDraft(saved);
    }
  }, [doctorId]);

  useEffect(() => {
    if (!dirty || !hasText) return;
    const timer = setTimeout(persistDraftNow, 500);
    return () => clearTimeout(timer);
  }, [titulo, texto, sourceUrl, dirty, hasText, persistDraftNow]);

  useEffect(() => {
    const flush = () => persistDraftNow();
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
    };
  }, [persistDraftNow]);

  function selectImageFile(file: File | undefined | null) {
    if (!file) return;
    if (file.size > MAX_TESTIMONIAL_BYTES) {
      setFieldErrors(prev => ({ ...prev, imagen: 'La imagen debe pesar como máximo 5 MB.' }));
      return;
    }
    setFieldErrors(prev => ({ ...prev, imagen: undefined }));
    setSelectedFile(file);
    setPreview(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  }

  function clearSelectedFile() {
    setSelectedFile(null);
    setPreview(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (busy) return;
    const file = event.dataTransfer.files?.[0];
    if (file) selectImageFile(file);
  }

  function restoreDraft() {
    if (!savedDraft) return;
    setTitulo(savedDraft.titulo);
    setTexto(savedDraft.texto_alternativo);
    setSourceUrl(savedDraft.source_url || CLINIC.mapsUrl);
    setDirty(true);
    setAutosavedAt(savedDraft.savedAt);
    setFieldErrors({});
    setNotice({ type: 'success', text: 'Borrador recuperado. Solo falta adjuntar la captura para subirlo.' });
  }

  async function submitUpload(publishNow: boolean) {
    if (busy) return;
    const cleanTitle = titulo.trim();
    const cleanText = texto.trim();
    const cleanSource = sourceUrl.trim() || CLINIC.mapsUrl;

    const nextErrors: typeof fieldErrors = {};
    if (cleanTitle.length < 2 || cleanTitle.length > 120) {
      nextErrors.titulo = 'Escribe un título o referencia de entre 2 y 120 caracteres.';
    }
    if (!selectedFile || selectedFile.size === 0) {
      nextErrors.imagen = 'Selecciona o arrastra una captura de imagen (PNG, JPG, WebP, AVIF, GIF o TIFF).';
    } else if (selectedFile.size > MAX_TESTIMONIAL_BYTES) {
      nextErrors.imagen = 'La imagen debe pesar como máximo 5 MB.';
    }
    if (cleanText.length < 10 || cleanText.length > 2000) {
      nextErrors.texto_alternativo = 'Incluye la transcripción de la reseña (mínimo 10 caracteres).';
    }
    if (!googleReviewUrl(cleanSource)) {
      nextErrors.source_url = 'Ingresa un enlace válido de Google (https://share.google/... o Google Maps).';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setNotice({ type: 'error', text: 'Revisa los campos marcados antes de guardar el testimonio.' });
      return;
    }

    setFieldErrors({});
    setNotice(null);
    setBusy(true);
    try {
      const preparedFile = await prepareImageForUpload(selectedFile!);
      const form = new FormData();
      form.set('titulo', cleanTitle);
      form.set('texto_alternativo', cleanText);
      form.set('source_url', cleanSource);
      form.set('imagen', preparedFile);
      if (publishNow) form.set('publicar_ahora', 'true');

      const response = await fetch('/api/testimonios', { method: 'POST', body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo subir el testimonio.');

      await load();
      draftRef.current.dirty = false;
      setDirty(false);
      setAutosavedAt('');
      clearAutosaveDraft(doctorId, 'testimonial');
      setSavedDraft(null);
      setTitulo('');
      setTexto('');
      setSourceUrl(CLINIC.mapsUrl);
      clearSelectedFile();

      const compressionNote =
        typeof result.originalBytes === 'number' && typeof result.compressedBytes === 'number'
          ? ` Comprimida a WebP (${formatBytes(result.originalBytes)} → ${formatBytes(result.compressedBytes)} · -${result.savedPercent ?? 0} %).`
          : '';
      setNotice({
        type: 'success',
        text: publishNow
          ? `Testimonio publicado en la portada.${compressionNote}`
          : `Testimonio guardado como borrador.${compressionNote}`,
      });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'No se pudo guardar.' });
    } finally {
      setBusy(false);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitUpload(false);
  }

  async function mutate(item: Testimonial, remove = false) {
    if (busy) return;
    setPendingDelete(null);
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch('/api/testimonios', {
        method: remove ? 'DELETE' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, publicado: !item.publicado }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo actualizar.');
      await load();
      setNotice({
        type: 'success',
        text: remove
          ? 'Testimonio eliminado permanentemente.'
          : item.publicado
            ? 'Testimonio retirado de la portada.'
            : 'Testimonio publicado en la portada.',
      });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'No se pudo actualizar.' });
    } finally {
      setBusy(false);
    }
  }

  function openEditModal(item: Testimonial) {
    setEditingItem(item);
    setEditTitle(item.titulo);
    setEditText(item.texto_alternativo);
    setEditSource(item.source_url);
    setEditError('');
  }

  async function saveEditModal(event: FormEvent) {
    event.preventDefault();
    if (!editingItem || busy) return;
    setEditError('');
    setBusy(true);
    try {
      const response = await fetch('/api/testimonios', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingItem.id,
          titulo: editTitle.trim(),
          texto_alternativo: editText.trim(),
          source_url: editSource.trim() || CLINIC.mapsUrl,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo actualizar el testimonio.');
      await load();
      setEditingItem(null);
      setNotice({ type: 'success', text: 'Texto del testimonio actualizado.' });
    } catch (error) {
      setEditError(error instanceof Error ? error.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  }

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (filterStatus === 'publicados' && !item.publicado) return false;
      if (filterStatus === 'borradores' && item.publicado) return false;
      return matchesSearchTerms([item.titulo, item.texto_alternativo], query);
    });
  }, [items, filterStatus, query]);

  const publishedCount = items.filter(i => i.publicado).length;
  const draftCount = items.length - publishedCount;

  return (
    <div className="space-y-8">
      {/* FORMULARIO MODERNO DE CARGA CON DRAG & DROP + CONVERSIÓN AUTOMÁTICA A WEBP */}
      <form noValidate onSubmit={handleFormSubmit} className="material-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8EFF6] px-3 py-1 text-[11px] font-bold text-[#8A3D7D]">
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              Conversión automática a WebP · Sin metadatos EXIF
            </span>
            <h2 className="mt-2 font-title text-3xl font-semibold text-[#513D49]">
              Subir reseña de paciente
            </h2>
            <p className="mt-1 text-xs leading-6 text-[#665D66]">
              Sube la captura en PNG, JPG, WebP, AVIF, GIF o TIFF (hasta 5 MB). La plataforma la comprime automáticamente a WebP ligero y genera 4 tamaños responsivos.
            </p>
            {autosavedAt && dirty && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8A3D7D]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#A14B92]" aria-hidden="true" />
                Texto autoguardado localmente · {formatAutosaveTime(autosavedAt)}
              </p>
            )}
          </div>
        </div>

        {savedDraft && !dirty && (
          <aside
            aria-label="Borrador autoguardado de testimonio"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D3E2] bg-[#F8EFF6] px-4 py-3 text-xs text-[#513D49]"
          >
            <p>
              <strong className="text-[#8A3D7D]">Texto autoguardado:</strong> «{savedDraft.titulo.trim() || 'Reseña sin título'}» · {formatAutosaveTime(savedDraft.savedAt)}
            </p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={restoreDraft} className="btn-cado-primary rounded-xl px-3 py-1.5 text-xs font-semibold">
                Recuperar texto
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAutosaveDraft(doctorId, 'testimonial');
                  setSavedDraft(null);
                }}
                className="btn-cado-secondary rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                Descartar
              </button>
            </div>
          </aside>
        )}

        <fieldset disabled={busy} className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
          {/* ZONA DE CARGA DE IMAGEN (DRAG & DROP + PREVIEW) */}
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-[#513D49]">
              1. Captura de la reseña (PNG, JPG, WebP, AVIF, GIF o TIFF · máx. 5 MB)
            </span>

            <input
              ref={fileInputRef}
              name="imagen"
              type="file"
              accept={ACCEPTED_MIME}
              aria-label="Seleccionar captura de reseña"
              aria-invalid={Boolean(fieldErrors.imagen) || undefined}
              className="sr-only"
              onChange={event => {
                const file = event.target.files?.[0];
                event.target.value = '';
                selectImageFile(file);
              }}
            />

            {!preview ? (
              <div
                onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`flex min-h-[240px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                  isDragging
                    ? 'border-[#A14B92] bg-[#F8EFF6]'
                    : fieldErrors.imagen
                      ? 'border-red-400 bg-red-50/40'
                      : 'border-[#B3BFBF] bg-[#F6F8F8] hover:border-[#A14B92] hover:bg-[#F8EFF6]/50'
                }`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#A14B92] shadow-xs">
                  <UploadCloud className="h-6 w-6" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-semibold text-[#513D49]">
                  Arrastra tu captura aquí o haz clic para seleccionar
                </p>
                <p className="mt-1 text-xs text-[#665D66]">
                  Se comprimirá automáticamente a WebP optimizado
                </p>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-4">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-semibold text-[#513D49]">
                    {selectedFile?.name} {selectedFile ? `· ${formatBytes(selectedFile.size)}` : ''}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-semibold text-[#8A3D7D] hover:underline"
                    >
                      Cambiar
                    </button>
                    <button
                      type="button"
                      onClick={clearSelectedFile}
                      aria-label="Quitar imagen seleccionada"
                      className="rounded-lg p-1 text-[#665D66] hover:bg-red-50 hover:text-red-700"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="overflow-hidden rounded-xl border border-[#E2E7E7] bg-white p-2">
                  <Image
                    src={preview}
                    alt="Vista previa de la reseña seleccionada"
                    width={800}
                    height={600}
                    unoptimized
                    className="mx-auto max-h-64 w-auto max-w-full rounded-lg object-contain"
                  />
                </div>
              </div>
            )}
            {fieldErrors.imagen && (
              <span role="alert" className="block text-xs font-medium text-red-700">
                {fieldErrors.imagen}
              </span>
            )}
          </div>

          {/* CAMPOS DE TEXTO */}
          <div className="space-y-4">
            <label className="block text-xs font-semibold text-[#513D49]">
              2. Título o referencia breve
              <input
                name="titulo"
                value={titulo}
                maxLength={120}
                aria-invalid={Boolean(fieldErrors.titulo) || undefined}
                onChange={e => {
                  setTitulo(e.target.value);
                  setDirty(true);
                  setFieldErrors(prev => ({ ...prev, titulo: undefined }));
                }}
                className={`mt-1.5 w-full rounded-xl border bg-white p-3 text-sm font-normal outline-none focus:border-[#A14B92] ${
                  fieldErrors.titulo ? 'border-red-500' : 'border-[#B3BFBF]'
                }`}
                placeholder="Ej.: Reseña de paciente en Google · Atención sin dolor"
              />
              {fieldErrors.titulo && (
                <span role="alert" className="mt-1 block text-xs font-medium text-red-700">
                  {fieldErrors.titulo}
                </span>
              )}
            </label>

            <label className="block text-xs font-semibold text-[#513D49]">
              3. Transcripción de la reseña (accesibilidad y SEO)
              <textarea
                name="texto_alternativo"
                value={texto}
                maxLength={2000}
                rows={4}
                aria-invalid={Boolean(fieldErrors.texto_alternativo) || undefined}
                onChange={e => {
                  setTexto(e.target.value);
                  setDirty(true);
                  setFieldErrors(prev => ({ ...prev, texto_alternativo: undefined }));
                }}
                className={`mt-1.5 w-full rounded-xl border bg-white p-3 text-sm font-normal outline-none focus:border-[#A14B92] ${
                  fieldErrors.texto_alternativo ? 'border-red-500' : 'border-[#B3BFBF]'
                }`}
                placeholder="Copia el texto de la reseña para lectores de pantalla y motores de búsqueda."
              />
              {fieldErrors.texto_alternativo && (
                <span role="alert" className="mt-1 block text-xs font-medium text-red-700">
                  {fieldErrors.texto_alternativo}
                </span>
              )}
            </label>

            <label className="block text-xs font-semibold text-[#513D49]">
              4. Enlace a Google Maps / reseña (ya viene prellenado con la ficha de CADO)
              <input
                name="source_url"
                type="url"
                value={sourceUrl}
                maxLength={2048}
                aria-invalid={Boolean(fieldErrors.source_url) || undefined}
                onChange={e => {
                  setSourceUrl(e.target.value);
                  setDirty(true);
                  setFieldErrors(prev => ({ ...prev, source_url: undefined }));
                }}
                className={`mt-1.5 w-full rounded-xl border bg-white p-3 text-xs font-normal outline-none focus:border-[#A14B92] ${
                  fieldErrors.source_url ? 'border-red-500' : 'border-[#B3BFBF]'
                }`}
              />
              {fieldErrors.source_url && (
                <span role="alert" className="mt-1 block text-xs font-medium text-red-700">
                  {fieldErrors.source_url}
                </span>
              )}
            </label>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="btn-cado-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold disabled:opacity-50"
              >
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>Guardar como borrador</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void submitUpload(true)}
                className="btn-cado-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold shadow-sm disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{busy ? 'Comprimiendo a WebP…' : 'Guardar y publicar en portada'}</span>
              </button>
            </div>
          </div>
        </fieldset>
      </form>

      {/* AVISOS PERSISTENTES DE ACCIÓN O CARGA */}
      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Cerrar aviso" className="rounded-lg p-1 hover:bg-black/5">
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
      {loadError && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {loadError}
        </p>
      )}

      {/* GALERÍA CON FILTROS Y BÚSQUEDA */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['todos', `Todos (${items.length})`],
                ['publicados', `Publicados (${publishedCount})`],
                ['borradores', `Borradores (${draftCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={filterStatus === key}
                onClick={() => setFilterStatus(key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  filterStatus === key
                    ? 'bg-[#A14B92] text-white shadow-xs'
                    : 'border border-[#E2E7E7] bg-white text-[#513D49] hover:bg-[#F8EFF6]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {items.length > 0 && (
            <div className="w-full sm:w-64">
              <ListSearch value={query} onChange={setQuery} label="Buscar testimonios" placeholder="Buscar por título o texto…" />
            </div>
          )}
        </div>

        {loading && (
          <div className="grid gap-6 lg:grid-cols-2">
            {[0, 1].map(n => (
              <div key={n} className="h-72 animate-pulse rounded-3xl border border-[#E2E7E7] bg-white p-6" />
            ))}
          </div>
        )}

        {!loading && filteredItems.length === 0 && (
          <p className="rounded-3xl border border-[#E2E7E7] bg-white p-7 text-sm text-[#665D66]">
            {items.length === 0
              ? 'Aún no has agregado testimonios. Sube tu primera captura arriba para mostrar reseñas reales en la portada.'
              : 'No hay testimonios que coincidan con el filtro o búsqueda.'}
          </p>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-2">
          {filteredItems.map(item => (
            <article key={item.id} className="material-card flex flex-col justify-between rounded-3xl bg-white p-6">
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-semibold text-[#513D49]">{item.titulo}</h3>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      item.publicado
                        ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                        : 'bg-[#F8EFF6] text-[#8A3D7D] ring-1 ring-[#E5D3E2]'
                    }`}
                  >
                    {item.publicado ? 'Publicado en portada' : 'Borrador privado'}
                  </span>
                </div>
                <div className="overflow-hidden rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-2">
                  <Image
                    src={`/api/testimonios/${item.id}/imagen?admin=1&w=640`}
                    alt={item.texto_alternativo}
                    width={640}
                    height={480}
                    unoptimized
                    className="mx-auto h-auto max-h-80 w-full rounded-xl object-contain"
                  />
                </div>
                <p className="mt-4 whitespace-pre-wrap text-xs leading-6 text-[#513D49]">{item.texto_alternativo}</p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#E2E7E7] pt-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void mutate(item)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50 ${
                    item.publicado ? 'btn-cado-secondary' : 'btn-cado-primary'
                  }`}
                >
                  {item.publicado ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{item.publicado ? 'Retirar de portada' : 'Publicar en portada'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => openEditModal(item)}
                  className="btn-cado-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-50"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Editar texto</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPendingDelete(item)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Eliminar</span>
                </button>
                <a
                  href={item.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#8A3D7D] hover:underline"
                >
                  <span>Fuente Google</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* MODAL EDICIÓN RÁPIDA */}
      {editingItem && (
        <Modal labelledBy="testimonial-edit-title" onClose={() => { if (!busy) setEditingItem(null); }} closeOnBackdrop={false}>
          <form onSubmit={saveEditModal} className="w-full max-w-lg space-y-4 rounded-3xl bg-white p-6 sm:p-7">
            <h2 id="testimonial-edit-title" className="font-title text-2xl font-semibold text-[#513D49]">
              Editar texto del testimonio
            </h2>
            <fieldset disabled={busy} className="space-y-4">
              <label className="block text-xs font-semibold text-[#513D49]">
                Título o referencia
                <input
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  maxLength={120}
                  className="mt-1.5 w-full rounded-xl border border-[#B3BFBF] p-3 text-sm outline-none focus:border-[#A14B92]"
                />
              </label>
              <label className="block text-xs font-semibold text-[#513D49]">
                Transcripción de la reseña
                <textarea
                  value={editText}
                  onChange={e => setEditText(e.target.value)}
                  maxLength={2000}
                  rows={4}
                  className="mt-1.5 w-full rounded-xl border border-[#B3BFBF] p-3 text-sm outline-none focus:border-[#A14B92]"
                />
              </label>
              <label className="block text-xs font-semibold text-[#513D49]">
                Enlace de Google
                <input
                  type="url"
                  value={editSource}
                  onChange={e => setEditSource(e.target.value)}
                  maxLength={2048}
                  className="mt-1.5 w-full rounded-xl border border-[#B3BFBF] p-3 text-xs outline-none focus:border-[#A14B92]"
                />
              </label>
              {editError && <p role="alert" className="text-xs font-semibold text-red-700">{editError}</p>}
              <div className="flex justify-end gap-2.5 pt-2">
                <button type="button" onClick={() => setEditingItem(null)} className="btn-cado-secondary rounded-xl px-4 py-2 text-xs font-semibold">
                  Cancelar
                </button>
                <button type="submit" className="btn-cado-primary rounded-xl px-4 py-2 text-xs font-semibold">
                  {busy ? 'Guardando…' : 'Guardar cambios'}
                </button>
              </div>
            </fieldset>
          </form>
        </Modal>
      )}

      {/* MODAL CONFIRMACIÓN ELIMINAR */}
      {pendingDelete && (
        <Modal labelledBy="testimonial-delete-title" onClose={() => { if (!busy) setPendingDelete(null); }}>
          <section className="w-full max-w-md space-y-5 rounded-3xl bg-white p-6">
            <h2 id="testimonial-delete-title" className="font-title text-2xl font-semibold">Eliminar testimonio</h2>
            <p className="text-sm leading-6 text-[#665D66]">
              ¿Eliminar el testimonio «{pendingDelete.titulo}» y todas sus variantes WebP? Esta acción no se puede deshacer.
            </p>
            <div className="flex justify-end gap-3">
              <button type="button" disabled={busy} onClick={() => setPendingDelete(null)} className="btn-cado-secondary rounded-xl px-4 py-2 text-xs font-semibold">
                Cancelar
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void mutate(pendingDelete, true)}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {busy ? 'Eliminando…' : 'Eliminar'}
              </button>
            </div>
          </section>
        </Modal>
      )}
    </div>
  );
}
