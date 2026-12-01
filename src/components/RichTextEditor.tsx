"use client";
import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { parseArticleContent, safeArticleLink } from "@/lib/article-content";

export default function RichTextEditor({ value, onChange, disabled }: { value: string; onChange: (value: string) => void; disabled?: boolean }) {
  const lastEmitted = useRef(value);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState("");
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, codeBlock: false, code: false, horizontalRule: false, link: { openOnClick: false } })],
    immediatelyRender: false,
    content: parseArticleContent(value),
    editorProps: { attributes: { role: "textbox", "aria-multiline": "true", "aria-labelledby": "article-content-label", class: "article-body min-h-64 p-4 text-sm outline-none" } },
    onUpdate: ({ editor: current }) => {
      const serialized = JSON.stringify(current.getJSON());
      lastEmitted.current = serialized;
      onChange(serialized);
    },
  });
  useEditorState({ editor, selector: ({ editor: current }) => current?.state });
  useEffect(() => {
    if (!editor || value === lastEmitted.current) return;
    lastEmitted.current = value;
    editor.commands.setContent(parseArticleContent(value), { emitUpdate: false });
  }, [editor, value]);
  useEffect(() => { editor?.setEditable(!disabled); }, [editor, disabled]);
  if (!editor) return <p className="min-h-64 p-4 text-sm" role="status">Cargando editor…</p>;
  const button = (label: string, active: boolean, action: () => void, text: string) => <button key={label} type="button" aria-label={label} aria-pressed={active} disabled={disabled} onClick={action} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${active ? "border-[#A14B92] bg-[#F8EFF6]" : "border-[#E2E7E7] bg-white"}`}>{text}</button>;
  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
      setLinkOpen(false);
      setLinkError("");
      return;
    }
    const href = safeArticleLink(trimmed);
    if (!href) {
      setLinkError("Utiliza una URL https, http o mailto válida.");
      return;
    }
    editor.chain().focus().setLink({ href }).run();
    setLinkOpen(false);
    setLinkError("");
  };
  return <div className="rounded-2xl border border-[#B3BFBF] bg-white focus-within:ring-2 focus-within:ring-[#A14B92]/30">
    <div role="group" aria-label="Formato del artículo" className="flex flex-wrap gap-2 border-b border-[#E2E7E7] p-3">
      {button("Negrita", editor.isActive("bold"), () => { editor.chain().focus().toggleBold().run(); }, "Negrita")}
      {button("Cursiva", editor.isActive("italic"), () => { editor.chain().focus().toggleItalic().run(); }, "Cursiva")}
      {button("Subtítulo", editor.isActive("heading", { level: 2 }), () => { editor.chain().focus().toggleHeading({ level: 2 }).run(); }, "Subtítulo")}
      {button("Lista con viñetas", editor.isActive("bulletList"), () => { editor.chain().focus().toggleBulletList().run(); }, "• Lista")}
      {button("Lista numerada", editor.isActive("orderedList"), () => { editor.chain().focus().toggleOrderedList().run(); }, "1. Lista")}
      {button("Cita", editor.isActive("blockquote"), () => { editor.chain().focus().toggleBlockquote().run(); }, "Cita")}
      {button("Enlace", editor.isActive("link") || linkOpen, () => {
        setLinkUrl(editor.getAttributes("link").href || "");
        setLinkError("");
        setLinkOpen((prev) => !prev);
      }, "Enlace")}
      <button type="button" disabled={!editor.can().undo() || disabled} onClick={() => editor.chain().focus().undo().run()} className="rounded-lg px-3 py-2 text-xs underline disabled:opacity-50">Deshacer</button>
    </div>
    {linkOpen && (
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E7E7] bg-[#F6F8F8] px-3 py-2.5 text-xs">
        <label htmlFor="editor-link-input" className="sr-only">URL del enlace</label>
        <input
          id="editor-link-input"
          type="url"
          value={linkUrl}
          onChange={(e) => { setLinkUrl(e.target.value); setLinkError(""); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyLink(); } if (e.key === "Escape") { setLinkOpen(false); } }}
          placeholder="https://… (vacío para quitar el enlace)"
          className="min-w-56 flex-1 rounded-lg border border-[#B3BFBF] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#A14B92]"
        />
        <button type="button" onClick={applyLink} className="btn-cado-primary rounded-lg px-3 py-1.5 text-xs font-semibold">Aplicar</button>
        <button type="button" onClick={() => { setLinkOpen(false); setLinkError(""); }} className="btn-cado-secondary rounded-lg px-3 py-1.5 text-xs">Cancelar</button>
        {linkError && <p role="alert" className="w-full text-red-700">{linkError}</p>}
      </div>
    )}
    <EditorContent editor={editor} />
  </div>;
}
