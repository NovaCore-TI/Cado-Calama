'use client';

import { useState } from 'react';

// Muestra una lista larga de a poco: los primeros `pageSize` elementos y un botón
// "Mostrar más". Así el panel no crece sin fin cuando hay cientos de registros.
// Llama a `reset()` cuando cambie la búsqueda o el filtro, para volver a la primera página.
export function usePagedList<T>(items: readonly T[], pageSize: number) {
  const [limit, setLimit] = useState(pageSize);
  const visible = items.slice(0, limit);
  return {
    visible,
    total: items.length,
    remaining: Math.max(0, items.length - visible.length),
    showMore: () => setLimit((current) => current + pageSize),
    reset: () => setLimit(pageSize),
    pageSize,
  };
}
