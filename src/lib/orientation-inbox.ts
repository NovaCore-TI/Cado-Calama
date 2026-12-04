// Organiza la Bandeja de Orientaciones Virtuales del panel (RF-20 y RF-21).
// "Por atender": citas Programadas, separadas en las que ya pasaron su hora
// (hay que cerrarlas) y las próximas. "Historial": citas Realizadas, No asistió
// y Canceladas, de la más reciente a la más antigua y agrupadas por mes.
// Funciones puras: no leen la base ni el reloj por su cuenta, para poder probarlas.

export const SESSION_MINUTES = 15;
export const HISTORY_PAGE_SIZE = 10;
const TIME_ZONE = 'America/Santiago';

export type InboxAppointment = {
  id: string;
  patientName: string;
  email: string;
  phone: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  status: string;
};

/** Fecha y hora actuales de Chile en formato comparable "YYYY-MM-DD HH:MM". */
export function chileNow(reference: Date = new Date()): string {
  // 'sv-SE' entrega "2026-12-03 22:20:00", que se compara bien como texto.
  return reference.toLocaleString('sv-SE', { timeZone: TIME_ZONE, hour12: false }).slice(0, 16);
}

/** Hora de término de la orientación (inicio + 15 min), en el mismo formato. */
export function appointmentEnd(date: string, time: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const end = new Date(Date.UTC(year, month - 1, day, hour, minute + SESSION_MINUTES));
  return end.toISOString().slice(0, 16).replace('T', ' ');
}

/** Una cita sale de "Por atender" en cuanto deja de estar Programada. */
export function isClosedStatus(status: string): boolean {
  return status !== 'Programada';
}

/** Texto sin tildes ni mayúsculas: "Atención" y "atencion" se encuentran igual. */
export function normalizeSearch(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function matchesAppointment(appointment: InboxAppointment, term: string): boolean {
  const needle = normalizeSearch(term);
  if (!needle) return true;
  return [appointment.patientName, appointment.id, appointment.email, appointment.phone]
    .some((value) => normalizeSearch(value ?? '').includes(needle));
}

const startKey = (a: InboxAppointment) => `${a.date} ${a.time}`;

/**
 * Separa las citas en tres listas.
 * `keepVisible` contiene las citas que el doctor cerró recién: siguen a la vista en
 * "Por atender" hasta que cambie de pestaña, para que alcance a registrar la derivación.
 */
export function splitInbox<T extends InboxAppointment>(
  appointments: T[],
  now: string,
  keepVisible: readonly string[] = [],
) {
  const keep = new Set(keepVisible);
  const active = appointments.filter((a) => !isClosedStatus(a.status) || keep.has(a.id));
  const history = appointments
    .filter((a) => isClosedStatus(a.status) && !keep.has(a.id))
    .sort((a, b) => startKey(b).localeCompare(startKey(a)));
  const byStart = (a: T, b: T) => startKey(a).localeCompare(startKey(b));
  return {
    // Ya terminó su horario y sigue Programada: el doctor debe indicar qué pasó.
    pendingClose: active.filter((a) => appointmentEnd(a.date, a.time) <= now).sort(byStart),
    upcoming: active.filter((a) => appointmentEnd(a.date, a.time) > now).sort(byStart),
    history,
  };
}

/** Agrupa una lista (ya ordenada) por mes, con un título como "noviembre de 2026". */
export function groupByMonth<T extends InboxAppointment>(appointments: T[]) {
  const groups: { key: string; label: string; items: T[] }[] = [];
  for (const appointment of appointments) {
    const key = appointment.date.slice(0, 7);
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      const [year, month] = key.split('-').map(Number);
      const label = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('es-CL', {
        month: 'long', year: 'numeric', timeZone: 'UTC',
      });
      group = { key, label: label.charAt(0).toUpperCase() + label.slice(1), items: [] };
      groups.push(group);
    }
    group.items.push(appointment);
  }
  return groups;
}
