// Restricted Tiptap JSON, rendered as React nodes. Raw HTML is never executed.
import { safeBlogImageUrl } from "./blog-images";

export interface ArticleNode {
  type: string;
  text?: string;
  attrs?: {
    level?: number;
    href?: string;
    start?: number;
    src?: string;
    alt?: string;
    width?: number;
    height?: number;
  };
  marks?: { type: string; attrs?: { href?: string } }[];
  content?: ArticleNode[];
}
export function safeArticleLink(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 2000 || /[\u0000-\u0020]/.test(value)) return;
  try { const url = new URL(value); if (["https:", "http:", "mailto:"].includes(url.protocol)) return url.href; } catch {}
}
function tryParseTiptapDoc(value: string): unknown | null {
  const trimmed = value.trimStart();
  if (!trimmed.startsWith("{")) return null;
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && (parsed as { type?: unknown }).type === "doc") {
      return parsed;
    }
  } catch {
    if (trimmed.startsWith('{"type":"doc"')) throw Error("Contenido JSON inválido.");
  }
  return null;
}
export function parseArticleContent(value: string): ArticleNode {
  const rawDoc = tryParseTiptapDoc(value);
  if (!rawDoc) {
    return { type: "doc", content: value.split(/\n\s*\n/).map(text => ({ type: "paragraph", content: text ? [{ type: "text", text }] : [] })) };
  }
  let count = 0;
  const clean = (node: unknown, depth = 0): ArticleNode => {
    if (++count > 5000 || depth > 20 || !node || typeof node !== "object") throw Error("Contenido demasiado complejo.");
    const input = node as ArticleNode;
    if (!["doc", "paragraph", "heading", "bulletList", "orderedList", "listItem", "blockquote", "hardBreak", "image", "text"].includes(input.type)) throw Error("Formato de contenido no permitido.");
    const result: ArticleNode = { type: input.type };
    if (input.type === "image") {
      const src = safeBlogImageUrl(input.attrs?.src);
      if (!src) throw Error("La imagen del artículo no es válida.");
      const alt = typeof input.attrs?.alt === "string" ? input.attrs.alt.trim().slice(0, 240) : "";
      const width = Number(input.attrs?.width);
      const height = Number(input.attrs?.height);
      result.attrs = {
        src,
        alt,
        ...(Number.isInteger(width) && width > 0 && width <= 4096 ? { width } : {}),
        ...(Number.isInteger(height) && height > 0 && height <= 4096 ? { height } : {}),
      };
      return result;
    }
    if (input.type === "text") {
      if (typeof input.text !== "string") throw Error("Texto inválido.");
      result.text = input.text;
      const seenMarks = new Set<string>();
      const rawMarks = Array.isArray(input.marks) ? input.marks : [];
      result.marks = [];
      for (const mark of rawMarks) {
        if (!mark || typeof mark !== "object" || typeof mark.type !== "string") continue;
        if (!["bold", "italic", "strike", "underline", "link"].includes(mark.type)) continue;
        if (seenMarks.has(mark.type) || result.marks.length >= 5) continue;
        seenMarks.add(mark.type);
        if (mark.type !== "link") {
          result.marks.push({ type: mark.type });
        } else {
          const href = safeArticleLink(mark.attrs?.href);
          if (!href) throw Error("El enlace debe usar https, http o mailto.");
          result.marks.push({ type: "link", attrs: { href } });
        }
      }
    }
    if (input.type === "heading") result.attrs = { level: input.attrs?.level === 3 ? 3 : 2 };
    if (input.type === "orderedList") result.attrs = { start: Math.max(1, Math.min(999, Number(input.attrs?.start) || 1)) };
    if (input.content) {
      if (!Array.isArray(input.content)) throw Error("Contenido inválido.");
      result.content = input.content.map(child => clean(child, depth + 1));
    }
    return result;
  };
  return clean(rawDoc);
}
export function articlePlainText(value: string): string {
  const walk = (node: ArticleNode): string => node.text || (node.content || []).map(walk).join(node.type === "doc" ? "\n\n" : " ");
  return walk(parseArticleContent(value));
}
export function normalizeArticleContent(value: string): string {
  if (value.length > 100000) throw Error("El contenido es demasiado largo.");
  const isDoc = tryParseTiptapDoc(value) !== null;
  const parsed = parseArticleContent(value);
  return isDoc ? JSON.stringify(parsed) : value.trim();
}
