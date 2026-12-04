'use client';

import { Search } from 'lucide-react';

// Buscador y pie "Mostrando X de Y · Mostrar más" para las listas del panel.
export function ListSearch({ value, onChange, label, placeholder }: {
  value: string; onChange: (value: string) => void; label: string; placeholder: string;
}) {
  return (
    <div className="relative">
      <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#766C75]" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[#B3BFBF] bg-white py-2.5 pl-10 pr-3 text-xs outline-none focus:border-[#A14B92]"
      />
    </div>
  );
}

export function ListPagerFooter({ shown, total, remaining, pageSize, onMore, noun }: {
  shown: number; total: number; remaining: number; pageSize: number; onMore: () => void; noun: string;
}) {
  if (total === 0) return null;
  return (
    <div className="space-y-2 pt-1">
      <p className="text-center text-[11px] text-[#766C75]" aria-live="polite">Mostrando {shown} de {total} {noun}</p>
      {remaining > 0 && (
        <button type="button" onClick={onMore} className="btn-cado-secondary w-full rounded-xl px-4 py-2 text-xs font-semibold">
          Mostrar {Math.min(pageSize, remaining)} más
        </button>
      )}
    </div>
  );
}
