'use client';

import { useState } from 'react';
import { AlertTriangle, HelpCircle } from 'lucide-react';
import { Modal } from './Modal';

export interface ConfirmDialogState {
  title: string;
  message: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  dialog,
  onClose,
}: {
  dialog: ConfirmDialogState;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const isDanger = dialog.tone === 'danger';

  async function handleConfirm() {
    if (busy) return;
    setBusy(true);
    try {
      await dialog.onConfirm();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal labelledBy="cado-confirm-dialog-title" onClose={() => { if (!busy) onClose(); }}>
      <section className="w-full max-w-md space-y-5 rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start gap-3">
          <span
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
              isDanger ? 'bg-red-50 text-red-700' : 'bg-[#F8EFF6] text-[#A14B92]'
            }`}
          >
            {isDanger ? (
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            ) : (
              <HelpCircle className="h-5 w-5" aria-hidden="true" />
            )}
          </span>
          <div className="space-y-1.5">
            <h2
              id="cado-confirm-dialog-title"
              className="font-title text-2xl font-semibold text-[#513D49]"
            >
              {dialog.title}
            </h2>
            <p className="text-sm leading-relaxed text-[#513D49]">{dialog.message}</p>
            {dialog.detail && (
              <p className="text-xs leading-relaxed text-[#665D66]">{dialog.detail}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-[#E2E7E7]">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="btn-cado-secondary rounded-xl px-4 py-2.5 text-xs font-semibold disabled:opacity-50"
          >
            {dialog.cancelLabel || 'Cancelar'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleConfirm()}
            className={`rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition disabled:opacity-60 ${
              isDanger
                ? 'bg-red-700 hover:bg-red-800'
                : 'bg-[#A14B92] hover:bg-[#8A3D7D]'
            }`}
          >
            {busy ? 'Aplicando…' : dialog.confirmLabel || 'Confirmar'}
          </button>
        </div>
      </section>
    </Modal>
  );
}
