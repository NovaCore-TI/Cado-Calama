export const VIRTUAL_TIMES = ["19:00", "19:15", "19:30", "19:45"];
export function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(value + "T12:00:00Z");
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}
// Duración de cada SAV y reglas de los bloques manuales que agrega el profesional.
export const SLOT_DURATION_MINUTES = 15;
export const MANUAL_STEP_MINUTES = 5;
export const LATEST_SLOT_START = "23:45";

function isFutureInChile(date: string, time: string, now: Date) {
  const today = now.toLocaleDateString("en-CA", {
    timeZone: "America/Santiago",
  });
  const currentTime = now.toLocaleTimeString("en-GB", {
    timeZone: "America/Santiago",
    hour12: false,
  });
  return date > today || (date === today && time + ":00" > currentTime);
}

/** Bloque de la grilla estándar (19:00, 19:15, 19:30 o 19:45) que aún no ocurre. */
export function futureChileSlot(
  date: unknown,
  time: unknown,
  now = new Date(),
) {
  if (
    !validDate(date) ||
    typeof time !== "string" ||
    !VIRTUAL_TIMES.includes(time)
  )
    return false;
  return isFutureInChile(date, time, now);
}

/** Hora de inicio válida para cualquier bloque: HH:MM, en pasos de 5 minutos, hasta las 23:45. */
export function validSlotTime(time: unknown): time is string {
  if (typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    return false;
  return Number(time.slice(3)) % MANUAL_STEP_MINUTES === 0 && time <= LATEST_SLOT_START;
}

/**
 * Bloque futuro con cualquier hora válida. Lo usan las API para aceptar tanto la grilla
 * estándar como los bloques manuales; la existencia del bloque la garantiza PostgreSQL.
 */
export function futureChileBookableSlot(
  date: unknown,
  time: unknown,
  now = new Date(),
) {
  if (!validDate(date) || !validSlotTime(time)) return false;
  return isFutureInChile(date, time, now);
}

function minutesOfDay(time: string) {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

/** Dos sesiones de 15 minutos se cruzan si empiezan a menos de 15 minutos entre sí. */
export function slotsOverlap(a: string, b: string) {
  return a !== b && Math.abs(minutesOfDay(a) - minutesOfDay(b)) < SLOT_DURATION_MINUTES;
}
export function validContactName(name: unknown) {
  return (
    typeof name === "string" &&
    name.trim().length >= 3 &&
    name.length <= 120 &&
    !/[\r\n]/.test(name)
  );
}

export function validContactEmail(email: unknown) {
  return (
    typeof email === "string" &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

export function validContactPhone(phone: unknown) {
  if (typeof phone !== "string" || phone.length > 25 || !/^\+?[0-9 ()-]+$/.test(phone))
    return false;
  const digits = phone.replace(/\D/g, "").length;
  return digits >= 8 && digits <= 15;
}

export function formatChileanPhone(phone: string) {
  const trimmed = phone.trim();
  if (!/^(?:\+56|0056|56)?[0-9 ()-]+$/.test(trimmed)) return trimmed;

  const compact = trimmed.replace(/[ ()-]/g, '');
  const national = compact.replace(/^(?:\+56|0056|56)(?=\d{9}$)/, '');
  const mobile = /^(9)(\d{4})(\d{4})$/.exec(national);
  if (mobile) return `+56 ${mobile[1]} ${mobile[2]} ${mobile[3]}`;

  const landline = /^([2-7]\d)(\d{3})(\d{4})$/.exec(national);
  return landline ? `+56 ${landline[1]} ${landline[2]} ${landline[3]}` : trimmed;
}

export function validContact(name: unknown, email: unknown, phone: unknown) {
  return validContactName(name) && validContactEmail(email) && validContactPhone(phone);
}
