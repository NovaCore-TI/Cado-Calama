"use client";

// Formulario del panel para crear o editar una guía para pacientes (RF-04).
// El doctor escribe el texto; el servidor genera el PDF con el diseño de CADO.
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Modal } from "./Modal";
import { GUIDE_LIMITS } from "@/lib/guide-input";
import {
  clearAutosaveDraft,
  formatAutosaveTime,
  writeAutosaveDraft,
  type GuideAutosaveDraft,
} from "@/lib/admin-autosave";

export interface EditableGuide {
  id: string; titulo: string; categoria: string; descripcion: string; activo: boolean;
  contenido: { heading: string; points: string[] }[];
}
type SectionDraft = { heading: string; pointsText: string };

const inputClass = "mt-1 w-full rounded-xl border border-[#B3BFBF] bg-white px-3 py-2 text-sm outline-none focus:border-[#A14B92]";
const labelClass = "block text-xs font-semibold text-[#513D49]";

/** Una línea del cuadro de texto = un punto de la guía. */
export function pointsFromText(text: string): string[] {
  return text.split(/\r?\n/).map((line) => line.replace(/^\s*[-•*]\s*/, "").trim()).filter(Boolean);
}

export function GuideEditor({ guide, categories, doctorId, initialDraft, onClose, onSaved }: {
  guide: EditableGuide | null; // null = guía nueva
  categories: string[];
  doctorId?: string;
  initialDraft?: GuideAutosaveDraft | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [titulo, setTitulo] = useState(initialDraft?.titulo ?? guide?.titulo ?? "");
  const [categoria, setCategoria] = useState(initialDraft?.categoria ?? guide?.categoria ?? "");
  const [descripcion, setDescripcion] = useState(initialDraft?.descripcion ?? guide?.descripcion ?? "");
  const [sections, setSections] = useState<SectionDraft[]>(
    initialDraft?.sections?.length
      ? initialDraft.sections
      : guide?.contenido.length
        ? guide.contenido.map((s) => ({ heading: s.heading, pointsText: s.points.join("\n") }))
        : [{ heading: "", pointsText: "" }],
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(Boolean(initialDraft));
  const [autosavedAt, setAutosavedAt] = useState(initialDraft?.savedAt ?? "");

  const hasContent = Boolean(
    titulo.trim() ||
    categoria.trim() ||
    descripcion.trim() ||
    sections.some((s) => s.heading.trim() || s.pointsText.trim()),
  );

  const latestRef = useRef({ titulo, categoria, descripcion, sections, dirty, hasContent, guideId: guide?.id ?? null });
  latestRef.current = { titulo, categoria, descripcion, sections, dirty, hasContent, guideId: guide?.id ?? null };

  const persistNow = useCallback(() => {
    const current = latestRef.current;
    if (!current.dirty || !current.hasContent) return;
    const saved = writeAutosaveDraft(doctorId, "guide", {
      guideId: current.guideId,
      titulo: current.titulo,
      categoria: current.categoria,
      descripcion: current.descripcion,
      sections: current.sections,
    });
    if (saved) setAutosavedAt(saved.savedAt);
  }, [doctorId]);

  useEffect(() => {
    if (!dirty || !hasContent) return;
    const timer = setTimeout(persistNow, 500);
    return () => clearTimeout(timer);
  }, [titulo, categoria, descripcion, sections, dirty, hasContent, persistNow]);

  useEffect(() => {
    const flush = () => persistNow();
    window.addEventListener("pagehide", flush);
    window.addEventListener("beforeunload", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("beforeunload", flush);
    };
  }, [persistNow]);

  const handleRequestClose = () => {
    if (saving) return;
    persistNow();
    onClose();
  };

  const handleDiscardDraft = () => {
    if (saving) return;
    latestRef.current.dirty = false;
    setDirty(false);
    clearAutosaveDraft(doctorId, "guide");
    onClose();
  };

  const updateSection = (index: number, patch: Partial<SectionDraft>) => {
    setDirty(true);
    setSections((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/recursos", {
        method: guide ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(guide ? { id: guide.id } : {}),
          titulo, categoria, descripcion,
          contenido: sections.map((s) => ({ heading: s.heading, points: pointsFromText(s.pointsText) })),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw Error(result.error || "No se pudo guardar la guía.");
      latestRef.current.dirty = false;
      setDirty(false);
      clearAutosaveDraft(doctorId, "guide");
      onSaved(guide
        ? "Guía actualizada. Quedó sin publicar: previsualízala y usa «Revisar y publicar»."
        : "Guía creada como borrador. Previsualízala y usa «Revisar y publicar» cuando esté lista.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la guía.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal labelledBy="guide-editor-title" onClose={handleRequestClose} closeOnBackdrop={false}>
      <form noValidate onSubmit={submit} aria-busy={saving} className="max-h-[92vh] w-full max-w-2xl space-y-5 overflow-y-auto rounded-3xl bg-white p-6 sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="guide-editor-title" className="font-title text-2xl font-semibold">{guide ? "Editar guía" : "Nueva guía para pacientes"}</h2>
            <p className="mt-1 text-xs leading-5 text-[#665D66]">
              Escribe el contenido; el PDF se genera con el diseño de CADO. Si cierras sin guardar, tu texto queda como borrador local para retomarlo después.
            </p>
            {autosavedAt && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8A3D7D]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#A14B92]" aria-hidden="true" />
                Borrador autoguardado localmente · {formatAutosaveTime(autosavedAt)}
              </p>
            )}
          </div>
          <button type="button" disabled={saving} onClick={handleRequestClose} className="btn-cado-secondary shrink-0 rounded-xl px-3 py-2 text-sm disabled:opacity-60">Cerrar</button>
        </div>

        <fieldset disabled={saving} className="space-y-5">
        {guide?.activo && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">
            Esta guía está publicada. Al guardar cambios se retirará de la biblioteca pública hasta que vuelvas a revisarla y publicarla.
          </p>
        )}

        <label className={labelClass}>Título
          <input value={titulo} onChange={(e) => { setTitulo(e.target.value); setDirty(true); }} maxLength={GUIDE_LIMITS.titulo.max} className={inputClass}
            placeholder="Ej.: Cuidados después de una limpieza dental" />
        </label>
        <label className={labelClass}>Categoría
          <input value={categoria} onChange={(e) => { setCategoria(e.target.value); setDirty(true); }} maxLength={GUIDE_LIMITS.categoria.max} list="guide-categories" className={inputClass}
            placeholder="Ej.: Postoperatorio" />
          <datalist id="guide-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </label>
        <label className={labelClass}>Descripción breve (aparece en la tarjeta)
          <textarea value={descripcion} onChange={(e) => { setDescripcion(e.target.value); setDirty(true); }} maxLength={GUIDE_LIMITS.descripcion.max} rows={3} className={inputClass} />
          <span className="mt-1 block text-right text-[11px] font-normal text-[#665D66]">{descripcion.trim().length}/{GUIDE_LIMITS.descripcion.max}</span>
        </label>

        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold text-[#513D49]">Secciones de la guía</legend>
          {sections.map((section, index) => (
            <div key={index} className="space-y-3 rounded-2xl border border-[#E2E7E7] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#A14B92]">Sección {index + 1}</span>
                {sections.length > 1 && (
                  <button type="button" onClick={() => { setDirty(true); setSections((prev) => prev.filter((_, i) => i !== index)); }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline">
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Quitar sección
                  </button>
                )}
              </div>
              <label className={labelClass}>Título de la sección
                <input value={section.heading} onChange={(e) => updateSection(index, { heading: e.target.value })} maxLength={GUIDE_LIMITS.encabezado.max}
                  className={inputClass} placeholder="Ej.: 1. Primeras 24 horas" />
              </label>
              <label className={labelClass}>Indicaciones (una por línea, máximo {GUIDE_LIMITS.puntos.max})
                <textarea value={section.pointsText} onChange={(e) => updateSection(index, { pointsText: e.target.value })} rows={4} className={inputClass}
                  placeholder={"Evitar alimentos muy calientes.\nCepillar con cepillo suave."} />
                <span className="mt-1 block text-right text-[11px] font-normal text-[#665D66]">{pointsFromText(section.pointsText).length} indicaciones</span>
              </label>
            </div>
          ))}
          {sections.length < GUIDE_LIMITS.secciones.max && (
            <button type="button" onClick={() => { setDirty(true); setSections((prev) => [...prev, { heading: "", pointsText: "" }]); }}
              className="btn-cado-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold">
              <Plus className="h-4 w-4" aria-hidden="true" /> Agregar sección
            </button>
          )}
        </fieldset>
        </fieldset>

        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E7E7] pt-4">
          {dirty && hasContent ? (
            <button type="button" disabled={saving} onClick={handleDiscardDraft} className="text-xs font-semibold text-red-700 hover:underline disabled:opacity-60">
              Descartar borrador
            </button>
          ) : <span />}
          <div className="flex items-center gap-3">
            <button type="button" disabled={saving} onClick={handleRequestClose} className="btn-cado-secondary rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60">
              {dirty && hasContent ? "Guardar borrador y cerrar" : "Cancelar"}
            </button>
            <button type="submit" disabled={saving} className="btn-cado-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60">
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {saving ? "Guardando…" : guide ? "Guardar cambios" : "Crear borrador"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
