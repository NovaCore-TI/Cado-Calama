'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { HelpCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog, type ConfirmDialogState } from '@/components/ConfirmDialog';
import { matchesSearchTerms } from '@/lib/text-search';
import { usePagedList } from '@/hooks/usePagedList';
import { ListPagerFooter, ListSearch } from './ListPager';
import { useLiveUpdates } from '@/hooks/useLiveUpdates';
import {
  clearAutosaveDraft,
  formatAutosaveTime,
  readAutosaveDraft,
  writeAutosaveDraft,
  type FaqAutosaveDraft,
} from '@/lib/admin-autosave';

interface AdminFaqRow {
  id: number;
  categoria: 'miedo' | 'vespertino' | 'dentalink' | 'procedimientos';
  pregunta: string;
  respuesta: string;
  orden: number;
  activo: boolean;
}

const CATEGORIES: { id: AdminFaqRow['categoria']; label: string }[] = [
  { id: 'miedo', label: 'Miedo y Ansiedad Dental' },
  { id: 'vespertino', label: 'Horarios Vespertinos' },
  { id: 'dentalink', label: 'Dentalink y Pagos' },
  { id: 'procedimientos', label: 'Tratamientos y Anestesia' },
];

const categoryLabel = (id: string) =>
  CATEGORIES.find((cat) => cat.id === id)?.label || id;

export default function FaqManager({ doctorId }: { doctorId?: string }) {
  const [items, setItems] = useState<AdminFaqRow[]>([]);
  const [faqQuery, setFaqQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [filterCat, setFilterCat] = useState<string>('todas');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [categoria, setCategoria] = useState<AdminFaqRow['categoria']>('miedo');
  const [pregunta, setPregunta] = useState('');
  const [respuesta, setRespuesta] = useState('');
  const [orden, setOrden] = useState<number>(1);
  const [activo, setActivo] = useState<boolean>(true);
  const [dirty, setDirty] = useState(false);
  const [autosavedAt, setAutosavedAt] = useState('');
  const [savedDraft, setSavedDraft] = useState<FaqAutosaveDraft | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ pregunta?: string; respuesta?: string; orden?: string }>({});
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const editingIdRef = useRef<number | null>(null);
  useEffect(() => {
    editingIdRef.current = editingId;
  }, [editingId]);

  useEffect(() => {
    setSavedDraft(readAutosaveDraft(doctorId, 'faq'));
  }, [doctorId]);

  const hasDraftText = Boolean(pregunta.trim() || respuesta.trim());
  const draftRef = useRef({ editingId, categoria, pregunta, respuesta, orden, activo, dirty, hasDraftText });
  draftRef.current = { editingId, categoria, pregunta, respuesta, orden, activo, dirty, hasDraftText };

  const persistDraftNow = useCallback(() => {
    const cur = draftRef.current;
    if (!cur.dirty || !cur.hasDraftText) return;
    const saved = writeAutosaveDraft(doctorId, 'faq', {
      editingId: cur.editingId,
      categoria: cur.categoria,
      pregunta: cur.pregunta,
      respuesta: cur.respuesta,
      orden: Number(cur.orden) || 0,
      activo: cur.activo,
    });
    if (saved) {
      setAutosavedAt(saved.savedAt);
      setSavedDraft(saved);
    }
  }, [doctorId]);

  useEffect(() => {
    if (!dirty || !hasDraftText) return;
    const timer = setTimeout(persistDraftNow, 500);
    return () => clearTimeout(timer);
  }, [editingId, categoria, pregunta, respuesta, orden, activo, dirty, hasDraftText, persistDraftNow]);

  useEffect(() => {
    const flush = () => persistDraftNow();
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
    };
  }, [persistDraftNow]);

  const loadFaqs = useCallback(async (signal?: AbortSignal) => {
    setError('');
    try {
      const response = await fetch('/api/faq?admin=1', { cache: 'no-store', signal });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        throw new Error(result.error || 'No se pudieron cargar las preguntas frecuentes.');
      }
      if (signal?.aborted) return;
      const list = (result.data || []) as AdminFaqRow[];
      setItems(list);
      if (editingIdRef.current === null) {
        const nextOrder = list.reduce((max, row) => Math.max(max, Number(row.orden) || 0), 0) + 1;
        setOrden(nextOrder);
      }
    } catch (err) {
      if (!signal?.aborted) {
        setError(err instanceof Error ? err.message : 'No se pudieron cargar las preguntas frecuentes.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useLiveUpdates({ scope: 'public', resources: ['faq'], skipInitialConnect: true }, () => loadFaqs());

  useEffect(() => {
    const controller = new AbortController();
    void loadFaqs(controller.signal);
    return () => controller.abort();
  }, [loadFaqs]);

  function resetForm(nextItems: AdminFaqRow[] = items, clearDraft = true) {
    draftRef.current.dirty = false;
    setDirty(false);
    setAutosavedAt('');
    if (clearDraft) {
      clearAutosaveDraft(doctorId, 'faq');
      setSavedDraft(null);
    }
    setEditingId(null);
    setCategoria('miedo');
    setPregunta('');
    setRespuesta('');
    const nextOrder = nextItems.reduce((max, row) => Math.max(max, Number(row.orden) || 0), 0) + 1;
    setOrden(nextOrder);
    setActivo(true);
    setFieldErrors({});
  }

  function restoreFaqDraft() {
    if (!savedDraft) return;
    setEditingId(savedDraft.editingId);
    setCategoria(savedDraft.categoria);
    setPregunta(savedDraft.pregunta);
    setRespuesta(savedDraft.respuesta);
    setOrden(savedDraft.orden);
    setActivo(savedDraft.activo);
    setDirty(true);
    setAutosavedAt(savedDraft.savedAt);
    setFieldErrors({});
    setError('');
    setMessage('Borrador de pregunta recuperado.');
  }

  function startEdit(item: AdminFaqRow) {
    setEditingId(item.id);
    setCategoria(item.categoria);
    setPregunta(item.pregunta);
    setRespuesta(item.respuesta);
    setOrden(item.orden);
    setActivo(item.activo);
    setFieldErrors({});
    setMessage('');
    setError('');
    window.scrollTo({ top: 240, behavior: 'smooth' });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const nextErrors: { pregunta?: string; respuesta?: string; orden?: string } = {};
    const q = pregunta.trim();
    const a = respuesta.trim();
    if (q.length < 5 || q.length > 300) {
      nextErrors.pregunta = 'Escribe una pregunta de entre 5 y 300 caracteres.';
    }
    if (a.length < 10 || a.length > 2000) {
      nextErrors.respuesta = 'Escribe una respuesta clara de entre 10 y 2000 caracteres.';
    }
    if (!Number.isInteger(orden) || orden < 0 || orden > 999) {
      nextErrors.orden = 'Usa un número entero entre 0 y 999.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError('Revisa los campos marcados antes de guardar.');
      return;
    }
    setFieldErrors({});
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const isEdit = editingId !== null;
      const response = await fetch('/api/faq', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { id: editingId } : {}),
          categoria,
          pregunta: q,
          respuesta: a,
          orden: Number(orden) || 0,
          activo,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok || !result.data) {
        throw new Error(result.error || 'No se pudo guardar la pregunta frecuente.');
      }
      const saved = result.data as AdminFaqRow;
      const nextList = (
        isEdit ? items.map((row) => (row.id === saved.id ? saved : row)) : [...items, saved]
      ).sort((a, b) => a.orden - b.orden || a.id - b.id);
      setItems(nextList);
      resetForm(nextList);
      setMessage(isEdit ? 'Pregunta frecuente actualizada y publicada en vivo.' : 'Pregunta frecuente agregada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la pregunta.');
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleActive(item: AdminFaqRow) {
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/faq', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, activo: !item.activo }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok || !result.data) {
        throw new Error(result.error || 'No se pudo cambiar el estado.');
      }
      const updated = result.data as AdminFaqRow;
      setItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      setMessage(updated.activo ? 'Pregunta visible en el sitio público.' : 'Pregunta ocultada del sitio público.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el estado.');
    } finally {
      setBusy(false);
    }
  }

  function handleDelete(item: AdminFaqRow) {
    if (busy) return;
    setConfirmDialog({
      title: 'Eliminar pregunta frecuente',
      message: `¿Eliminar permanentemente «${item.pregunta}»?`,
      detail: 'Dejará de aparecer en la página pública de Preguntas Frecuentes.',
      confirmLabel: 'Eliminar pregunta',
      tone: 'danger',
      onConfirm: async () => {
        setBusy(true);
        setError('');
        setMessage('');
        try {
          const response = await fetch('/api/faq', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: item.id }),
          });
          const result = await response.json();
          if (!response.ok || !result.ok) {
            throw new Error(result.error || 'No se pudo eliminar la pregunta.');
          }
          setItems((prev) => {
            const nextList = prev.filter((row) => row.id !== item.id);
            if (editingIdRef.current === item.id) resetForm(nextList);
            return nextList;
          });
          setMessage('Pregunta frecuente eliminada.');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'No se pudo eliminar la pregunta.');
        } finally {
          setBusy(false);
        }
      },
    });
  }

  // Filtro por categoría + búsqueda sin tildes; se muestran de a 10 para que la lista no crezca sin fin.
  const filteredItems = (filterCat === 'todas' ? items : items.filter((item) => item.categoria === filterCat))
    .filter((item) => matchesSearchTerms([item.pregunta, item.respuesta], faqQuery));
  const faqPager = usePagedList(filteredItems, 10);

  return (
    <div className="grid gap-8 xl:grid-cols-[1.1fr_1.2fr]">
      <form
        noValidate
        onSubmit={handleSubmit}
        className="material-card-tonal space-y-5 rounded-3xl p-6 sm:p-8"
      >
        <div>
          <h2 className="font-title text-2xl font-semibold text-[#513D49]">
            {editingId !== null ? 'Editar pregunta frecuente' : 'Nueva pregunta frecuente'}
          </h2>
          <p className="text-xs text-[#766C75]">
            Los cambios se reflejan automáticamente en la página pública de Preguntas Frecuentes (/faq). Si sales sin guardar, tu texto queda como borrador local.
          </p>
          {autosavedAt && dirty && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8A3D7D]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#A14B92]" aria-hidden="true" />
              Borrador autoguardado localmente · {formatAutosaveTime(autosavedAt)}
            </p>
          )}
        </div>

        {savedDraft && !dirty && (
          <aside aria-label="Borrador autoguardado de pregunta frecuente" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D3E2] bg-[#F8EFF6] px-4 py-3 text-xs text-[#513D49]">
            <p>
              <strong className="text-[#8A3D7D]">Borrador autoguardado:</strong> «{savedDraft.pregunta.trim() || 'Pregunta sin título'}» · {formatAutosaveTime(savedDraft.savedAt)}
            </p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={restoreFaqDraft} className="btn-cado-primary rounded-xl px-3 py-1.5 text-xs font-semibold">
                Recuperar borrador
              </button>
              <button type="button" onClick={() => { clearAutosaveDraft(doctorId, 'faq'); setSavedDraft(null); }} className="btn-cado-secondary rounded-xl px-3 py-1.5 text-xs font-semibold">
                Descartar
              </button>
            </div>
          </aside>
        )}

        <fieldset disabled={busy} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_110px]">
            <label className="block text-xs font-semibold text-[#513D49]">
              Categoría
              <select
                value={categoria}
                onChange={(e) => { setCategoria(e.target.value as AdminFaqRow['categoria']); setDirty(true); }}
                className="mt-1.5 w-full rounded-2xl border border-[#B3BFBF] bg-white p-3 text-sm font-semibold text-[#513D49] outline-none focus:border-[#A14B92]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-semibold text-[#513D49]">
              Orden
              <input
                type="number"
                min={0}
                max={999}
                value={orden}
                aria-invalid={Boolean(fieldErrors.orden) || undefined}
                onChange={(e) => { setOrden(Number(e.target.value)); setDirty(true); setFieldErrors((prev) => ({ ...prev, orden: undefined })); }}
                className={`mt-1.5 w-full rounded-2xl border bg-white p-3 text-sm outline-none focus:border-[#A14B92] ${fieldErrors.orden ? 'border-red-500' : 'border-[#B3BFBF]'}`}
              />
              {fieldErrors.orden && <span role="alert" className="mt-1 block text-[11px] font-medium text-red-700">{fieldErrors.orden}</span>}
            </label>
          </div>

          <label className="block text-xs font-semibold text-[#513D49]">
            Pregunta
            <input
              type="text"
              maxLength={300}
              value={pregunta}
              aria-invalid={Boolean(fieldErrors.pregunta) || undefined}
              onChange={(e) => { setPregunta(e.target.value); setDirty(true); setFieldErrors((prev) => ({ ...prev, pregunta: undefined })); }}
              placeholder="Ej: ¿Cuánto dura una Sesión de Acercamiento Virtual?"
              className={`mt-1.5 w-full rounded-2xl border bg-white p-3 text-sm outline-none focus:border-[#A14B92] ${fieldErrors.pregunta ? 'border-red-500' : 'border-[#B3BFBF]'}`}
            />
            {fieldErrors.pregunta && <span role="alert" className="mt-1 block text-[11px] font-medium text-red-700">{fieldErrors.pregunta}</span>}
          </label>

          <label className="block text-xs font-semibold text-[#513D49]">
            Respuesta
            <textarea
              maxLength={2000}
              rows={5}
              value={respuesta}
              aria-invalid={Boolean(fieldErrors.respuesta) || undefined}
              onChange={(e) => { setRespuesta(e.target.value); setDirty(true); setFieldErrors((prev) => ({ ...prev, respuesta: undefined })); }}
              placeholder="Redacta una respuesta clara y empática para los pacientes..."
              className={`mt-1.5 w-full rounded-2xl border bg-white p-3 text-sm outline-none focus:border-[#A14B92] ${fieldErrors.respuesta ? 'border-red-500' : 'border-[#B3BFBF]'}`}
            />
            {fieldErrors.respuesta && <span role="alert" className="mt-1 block text-[11px] font-medium text-red-700">{fieldErrors.respuesta}</span>}
          </label>

          <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#513D49]">
            <input
              type="checkbox"
              checked={activo}
              onChange={(e) => { setActivo(e.target.checked); setDirty(true); }}
              className="h-4 w-4 accent-[#A14B92]"
            />
            <span>Visible inmediatamente en la página pública (/faq)</span>
          </label>

          {message && <p role="status" className="text-xs font-semibold text-emerald-800">{message}</p>}
          {error && <p role="alert" className="text-xs font-semibold text-red-700">{error}</p>}

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            {editingId !== null && (
              <button
                type="button"
                onClick={() => resetForm()}
                className="btn-cado-secondary rounded-xl px-4 py-2.5 text-xs font-semibold"
              >
                Cancelar edición
              </button>
            )}
            <button
              type="submit"
              className="btn-cado-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold shadow-sm disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{busy ? 'Guardando…' : editingId !== null ? 'Guardar cambios' : 'Agregar pregunta'}</span>
            </button>
          </div>
        </fieldset>
      </form>

      <section className="material-card-tonal space-y-4 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[#A14B92]" aria-hidden="true" />
            <h2 className="font-title text-2xl font-semibold text-[#513D49]">
              Preguntas registradas
            </h2>
          </div>
          <span className="rounded-full bg-[#A14B92]/10 px-3 py-1 text-xs font-bold text-[#A14B92]">
            {items.length}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => { setFilterCat('todas'); faqPager.reset(); }}
            className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
              filterCat === 'todas' ? 'bg-[#A14B92] text-white' : 'border border-[#E2E7E7] bg-white text-[#513D49]'
            }`}
          >
            Todas ({items.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => { setFilterCat(cat.id); faqPager.reset(); }}
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                filterCat === cat.id ? 'bg-[#A14B92] text-white' : 'border border-[#E2E7E7] bg-white text-[#513D49]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <ListSearch value={faqQuery} onChange={(value) => { setFaqQuery(value); faqPager.reset(); }}
          label="Buscar preguntas registradas" placeholder="Buscar en preguntas y respuestas…" />

        {loading ? (
          <p role="status" className="py-6 text-xs text-[#766C75]">Cargando preguntas frecuentes…</p>
        ) : filteredItems.length === 0 ? (
          <p className="rounded-2xl border border-[#E2E7E7] bg-white p-6 text-center text-xs text-[#766C75]">
            {faqQuery.trim() ? 'No hay preguntas que coincidan con la búsqueda.' : 'No hay preguntas registradas en esta categoría.'}
          </p>
        ) : (
          <div className="space-y-3">
            {faqPager.visible.map((item) => (
              <article
                key={item.id}
                className="space-y-2 rounded-2xl border border-[#E2E7E7] bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#A14B92]">
                    #{item.orden} · {categoryLabel(item.categoria)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      item.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {item.activo ? 'Visible' : 'Oculta'}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[#513D49]">{item.pregunta}</h3>
                <p className="text-xs leading-relaxed text-[#665D66]">{item.respuesta}</p>
                <div className="flex flex-wrap items-center gap-3 border-t border-[#E2E7E7]/70 pt-2 text-xs">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => startEdit(item)}
                    className="inline-flex items-center gap-1 font-semibold text-[#513D49] hover:underline"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleToggleActive(item)}
                    className="font-semibold text-[#A14B92] hover:underline"
                  >
                    {item.activo ? 'Ocultar' : 'Mostrar'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(item)}
                    className="ml-auto inline-flex items-center gap-1 font-semibold text-red-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </article>
            ))}
            <ListPagerFooter shown={faqPager.visible.length} total={faqPager.total} remaining={faqPager.remaining}
              pageSize={faqPager.pageSize} onMore={faqPager.showMore} noun="preguntas" />
          </div>
        )}
      </section>
      {confirmDialog && (
        <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
      )}
    </div>
  );
}
