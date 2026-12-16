"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Download, FileText, Pencil, Plus, RefreshCw } from "lucide-react";
import { Modal } from "./Modal";
import { matchesSearchTerms } from "@/lib/text-search";
import { usePagedList } from "@/hooks/usePagedList";
import { ListPagerFooter, ListSearch } from "./admin/ListPager";

const PdfPreview = dynamic(() => import("./PdfPreview").then((m) => m.PdfPreview), { ssr: false });
const GuideEditor = dynamic(() => import("./GuideEditor").then((m) => m.GuideEditor), { ssr: false });

// 6 guías = dos filas de tres; el resto se muestra con "Mostrar más".
const GUIDES_PAGE_SIZE = 6;
import { useLiveUpdates } from '@/hooks/useLiveUpdates';
import { CLINIC } from '@/lib/clinic';
import {
  clearAutosaveDraft,
  formatAutosaveTime,
  readAutosaveDraft,
  type GuideAutosaveDraft,
} from '@/lib/admin-autosave';

export interface GuideItem {
  id: string; slug: string; titulo: string; categoria: string; descripcion: string;
  contenido: { heading: string; points: string[] }[];
  activo: boolean; revisado_en: string | null; pages: number; bytes: number; fileName: string;
}
export function GuideLibrary({ admin = false, doctorId, initialGuides }: { admin?: boolean; doctorId?: string; initialGuides?: GuideItem[] }) {
  const [guides, setGuides] = useState<GuideItem[]>(initialGuides ?? []);
  const [loading, setLoading] = useState(initialGuides === undefined);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<GuideItem | null>(null);
  const [pendingToggle, setPendingToggle] = useState<GuideItem | null>(null);
  const [reload, setReload] = useState(0);
  // Editor del panel: "nueva" para crear, una guía para editarla, null cerrado.
  const [editing, setEditing] = useState<GuideItem | "nueva" | null>(null);
  const [editingDraft, setEditingDraft] = useState<GuideAutosaveDraft | null>(null);
  const [savedDraft, setSavedDraft] = useState<GuideAutosaveDraft | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!admin) return;
    setSavedDraft(readAutosaveDraft(doctorId, "guide"));
  }, [admin, doctorId, editing]);
  const filteredGuides = guides.filter(guide => matchesSearchTerms([guide.titulo, guide.categoria, guide.descripcion], query));
  const pager = usePagedList(filteredGuides, GUIDES_PAGE_SIZE);
  useLiveUpdates(
    { scope: admin ? 'staff' : 'public', resources: ['guides'], skipInitialConnect: initialGuides !== undefined, deferIdle: !admin && initialGuides !== undefined },
    () => setReload(value => value + 1),
  );
  useEffect(() => {
    if (reload === 0 && initialGuides !== undefined) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch("/api/recursos" + (admin ? "?admin=1" : ""), { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const result = await response.json();
        if (!response.ok || !result.ok) throw Error(result.error || "No se pudo cargar la biblioteca.");
        if (controller.signal.aborted) return;
        setGuides(result.data);
        setSelected(current => current ? result.data.find((guide: GuideItem) => guide.id === current.id) || null : null);
      }).catch(err => { if (!controller.signal.aborted) { setGuides(prev => prev.length ? prev : []); setError(err.message); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [admin, reload, initialGuides]);
  const download = async (guide: GuideItem) => {
    if (busy) return;
    setBusy(guide.id); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/recursos/download?id=${guide.slug}${admin ? "&admin=1" : ""}`, {
        cache: "no-store", headers: { "Idempotency-Key": crypto.randomUUID() },
      });
      if (!response.ok) throw Error((await response.json()).error || "No se pudo descargar el PDF.");
      if (!response.headers.get("content-type")?.includes("application/pdf")) throw Error("El servidor no entregó un PDF.");
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = guide.fileName;
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setMessage("PDF recibido. Revisa las descargas de tu navegador para guardarlo.");
    } catch (err) { setError(err instanceof Error ? err.message : "No se pudo descargar el PDF."); }
    finally { setBusy(null); }
  };
  const publish = async (guide: GuideItem) => {
    if (busy) return;
    setPendingToggle(null);
    setBusy(guide.id); setError("");
    try {
      const response = await fetch("/api/recursos", { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: guide.id, activo: !guide.activo, confirmacionRevision: true }),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || "No se pudo guardar.");
      setMessage(guide.activo ? "Guía retirada de la biblioteca y de su descarga pública." : "Guía revisada y publicada.");
      setReload(value => value + 1);
    } catch (err) { setError(err instanceof Error ? err.message : "No se pudo guardar."); }
    finally { setBusy(null); }
  };
  return <>
    {admin && <div className="mb-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-5 text-[#665D66]">Crea una guía escribiendo su contenido. Quedará como borrador hasta que la revises y publiques.</p>
        <button type="button" onClick={() => { setMessage(""); setEditingDraft(null); setEditing("nueva"); }} className="btn-cado-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold">
          <Plus size={16} aria-hidden="true" /> Nueva guía
        </button>
      </div>
      {savedDraft && !editing && (
        <aside aria-label="Borrador autoguardado de guía" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D3E2] bg-[#F8EFF6] px-4 py-3 text-xs text-[#513D49]">
          <p>
            <strong className="text-[#8A3D7D]">Borrador autoguardado:</strong> «{savedDraft.titulo.trim() || "Guía sin título"}» · {formatAutosaveTime(savedDraft.savedAt)}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const matched = savedDraft.guideId ? guides.find((g) => g.id === savedDraft.guideId) ?? null : null;
                setEditingDraft(savedDraft);
                setEditing(matched ?? "nueva");
              }}
              className="btn-cado-primary rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              Retomar borrador
            </button>
            <button
              type="button"
              onClick={() => { clearAutosaveDraft(doctorId, "guide"); setSavedDraft(null); }}
              className="btn-cado-secondary rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              Descartar
            </button>
          </div>
        </aside>
      )}
    </div>}
    <div className="min-h-8" aria-live="polite">
      {loading && <p className="text-sm text-[#665D66]">Cargando biblioteca…</p>}
      {message && <p role="status" className="text-sm text-emerald-800">{message}</p>}
      {error && <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}
        <button onClick={() => setReload(value => value + 1)} className="ml-3 inline-flex items-center gap-1 underline"><RefreshCw size={14} /> Reintentar</button>
      </div>}
    </div>
    {!loading && !error && guides.length === 0 && <p className="rounded-3xl border border-[#E2E7E7] bg-white p-7 text-sm">Las guías estarán disponibles después de su revisión profesional.</p>}
    {(guides.length > GUIDES_PAGE_SIZE || query.length > 0) && <div className="mb-5 max-w-md">
      <ListSearch value={query} onChange={value => { setQuery(value); pager.reset(); }} label="Buscar guías" placeholder="Buscar por título, categoría o tema…" />
    </div>}
    {guides.length > 0 && filteredGuides.length === 0 && <p className="rounded-3xl border border-[#E2E7E7] bg-white p-7 text-sm">No hay guías que coincidan con la búsqueda.</p>}
    <div className="grid gap-6 md:grid-cols-3">
      {pager.visible.map(guide => <article key={guide.id} data-spotlight={!admin || undefined} className={`material-card flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl bg-white p-7 ${admin ? "" : "cado-hover-card cado-card-accent cado-spotlight-card"}`}>
        <div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2"><FileText className="h-8 w-8 text-[#A14B92]" aria-hidden="true" /><span className="rounded-full bg-[#F8EFF6] px-3 py-1 text-xs font-semibold text-[#8A3D7D]">{guide.categoria}</span></div>
          <h2 className="font-title text-2xl font-semibold leading-snug">{guide.titulo}</h2>
          <p className="mt-3 text-sm leading-7 text-[#665D66]">{guide.descripcion}</p>
          {admin && <p className="mt-3 text-xs font-semibold">{guide.activo ? "Publicada" : "Retirada / pendiente de revisión"}</p>}
        </div>
        <div className="mt-7 space-y-3 border-t border-[#E2E7E7] pt-5">
          <p className="text-xs text-[#665D66]">{guide.pages} {guide.pages === 1 ? "página" : "páginas"} · {(guide.bytes / 1024).toFixed(1)} KB · PDF</p>
          <button onClick={() => setSelected(guide)} className="text-sm font-semibold text-[#8A3D7D] underline">Previsualizar guía<span className="sr-only">: {guide.titulo}</span></button>
          <button disabled={!!busy} onClick={() => void download(guide)} className="btn-cado-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold disabled:opacity-60"><Download size={16} />{busy === guide.id ? "Procesando…" : "Descargar guía PDF"}</button>
          {admin && <button type="button" disabled={!!busy} onClick={() => {
            setMessage("");
            const matchingDraft = savedDraft && savedDraft.guideId === guide.id ? savedDraft : null;
            setEditingDraft(matchingDraft);
            setEditing(guide);
          }} className="btn-cado-secondary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold disabled:opacity-60"><Pencil size={14} aria-hidden="true" />Editar texto<span className="sr-only">: {guide.titulo}</span></button>}
          {admin && <button disabled={!!busy} onClick={() => setPendingToggle(guide)} className="btn-cado-secondary w-full rounded-xl px-4 py-3 text-xs font-semibold disabled:opacity-60">{guide.activo ? "Retirar publicación" : "Revisar y publicar"}</button>}
        </div>
      </article>)}
    </div>
    {guides.length > GUIDES_PAGE_SIZE && <div className="mx-auto mt-6 max-w-sm">
      <ListPagerFooter shown={pager.visible.length} total={pager.total} remaining={pager.remaining} pageSize={pager.pageSize} onMore={pager.showMore} noun="guías" />
    </div>}
    {pendingToggle && <Modal labelledBy="guide-confirm-title" onClose={() => setPendingToggle(null)}>
      <section className="w-full max-w-md space-y-5 rounded-3xl bg-white p-6">
        <h2 id="guide-confirm-title" className="font-title text-2xl font-semibold">
          {pendingToggle.activo ? "Retirar guía pública" : "Confirmar revisión clínica"}
        </h2>
        <p className="text-sm leading-6 text-[#665D66]">
          {pendingToggle.activo
            ? `¿Retirar «${pendingToggle.titulo}» de la biblioteca pública y deshabilitar su descarga?`
            : `¿Confirmas que revisaste el PDF completo de «${pendingToggle.titulo}» y apruebas su contenido clínico para pacientes?`}
        </p>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => setPendingToggle(null)} className="btn-cado-secondary rounded-xl px-4 py-2 text-xs font-semibold">Cancelar</button>
          <button type="button" disabled={!!busy} onClick={() => void publish(pendingToggle)} className="btn-cado-primary rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60">
            {pendingToggle.activo ? "Retirar publicación" : "Confirmar y publicar"}
          </button>
        </div>
      </section>
    </Modal>}
    {editing && <GuideEditor
      guide={editing === "nueva" ? null : editing}
      categories={[...new Set(guides.map(guide => guide.categoria))]}
      doctorId={doctorId}
      initialDraft={editingDraft}
      onClose={() => { setEditing(null); setEditingDraft(null); }}
      onSaved={text => { setEditing(null); setEditingDraft(null); setSavedDraft(null); setError(""); setMessage(text); setReload(value => value + 1); }}
    />}
    {selected && <Modal labelledBy="guide-preview-title" onClose={() => setSelected(null)}>
      <section className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-5 sm:p-8">
        <div className="mb-5 flex items-start justify-between gap-3"><h2 id="guide-preview-title" className="font-title text-2xl font-semibold">{selected.titulo}</h2><button onClick={() => setSelected(null)} className="btn-cado-secondary shrink-0 rounded-xl px-3 py-2 text-sm">Cerrar</button></div>
        <PdfPreview key={JSON.stringify(selected.contenido)} title={selected.titulo} url={`/api/recursos/download?id=${selected.slug}&preview=1${admin ? "&admin=1" : ""}`} />
        <a href={`/api/recursos/download?id=${selected.slug}&preview=1${admin ? "&admin=1" : ""}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-[#8A3D7D] underline">Abrir PDF en otra pestaña</a>
        <details className="mt-5 text-sm leading-7"><summary className="cursor-pointer font-semibold">Leer versión en texto</summary><p className="mt-3">{selected.descripcion}</p>{!selected.revisado_en && <p>Borrador para revisión profesional. No publicado para pacientes.</p>}{selected.contenido.map(section => <section key={section.heading} className="mt-4"><h3 className="font-semibold">{section.heading}</h3>{section.points.map(point => <p className="mt-2" key={point}>{point}</p>)}</section>)}<p className="mt-4">Contacto CADO · {CLINIC.phones[0].name}: {CLINIC.phones[0].display}. {CLINIC.address}.</p><p>Material educativo. No sustituye la evaluación presencial ni las indicaciones individuales de tu profesional.</p></details>
      </section>
    </Modal>}
  </>;
}
