'use client';

import { X } from 'lucide-react';
import { Modal } from '@/components/Modal';
import { ArticleContent } from '@/components/ArticleContent';
import type { BlogPost } from '@/context/CadoContext';

export function ArticlePreviewModal({
  post,
  onClose,
}: {
  post: BlogPost;
  onClose: () => void;
}) {
  return (
    <Modal labelledBy="post-preview-title" onClose={onClose}>
      <article className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] bg-white p-6 shadow-2xl sm:p-9 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-semibold">Vista previa · {post.published ? 'Publicado' : 'Borrador'}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="rounded-xl border border-[#B3BFBF] p-2 hover:bg-[#F6F8F8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ArticleContent heading="h2" headingId="post-preview-title" {...post} />

        <div className="pt-3 border-t border-[#E2E7E7] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-cado-secondary rounded-xl px-5 py-2 text-xs font-semibold"
          >
            Cerrar vista previa
          </button>
        </div>
      </article>
    </Modal>
  );
}

export function DeleteArticleModal({
  post,
  busy,
  error,
  onClose,
  onConfirm,
}: {
  post: BlogPost;
  busy: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal labelledBy="delete-post-title" onClose={onClose}>
      <section className="w-full max-w-lg space-y-4 rounded-3xl bg-white p-6 shadow-xl">
        <h2 id="delete-post-title" className="font-title text-3xl font-semibold">Eliminar artículo</h2>
        <p className="text-sm">«{post.title}» se eliminará de forma permanente.</p>
        {post.published && <p className="text-sm">El artículo se retirará del blog público y del sitemap.</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {busy && <p role="status" className="text-sm">Eliminando artículo…</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="btn-cado-secondary px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Eliminar artículo
          </button>
        </div>
      </section>
    </Modal>
  );
}
