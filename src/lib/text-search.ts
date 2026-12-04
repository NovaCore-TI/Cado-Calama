// Búsqueda de texto tolerante para el sitio (FAQ, CADO-43 / RF-03) y el panel.
// Los pacientes suelen escribir sin tildes desde el teléfono: "atencion" debe
// encontrar "atención". Solo se normaliza para comparar; lo que se muestra no cambia.

/**
 * Quita tildes y diacríticos, pasa a minúsculas y colapsa espacios.
 * NFD separa cada letra de su tilde ("ó" → "o" + U+0301) y el rango
 * U+0300–U+036F contiene esas tildes sueltas, que se eliminan.
 */
export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * true si cada palabra buscada aparece en alguno de los textos, en cualquier orden.
 * "duracion sesion" encuentra "¿Cuánto dura la sesión? ... duración ...".
 * Una búsqueda vacía coincide con todo.
 */
export function matchesSearchTerms(texts: readonly (string | null | undefined)[], term: string): boolean {
  const words = normalizeSearch(term).split(' ').filter(Boolean);
  if (words.length === 0) return true;
  const haystack = normalizeSearch(texts.filter(Boolean).join(' '));
  return words.every((word) => haystack.includes(word));
}
