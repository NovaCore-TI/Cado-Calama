import { futureChileSlot, slotsOverlap, VIRTUAL_TIMES } from "./booking-validation";

/**
 * Bloques de la grilla estándar (19:00–19:45) que se pueden agregar a una fecha sin
 * repetir ni cruzarse con bloques o citas que ya existen ese día (incluidos los manuales).
 */
export function standardSlotsForDate(date: string, available: string[], occupied: string[], now = new Date()) {
  const taken = [...available, ...occupied]
    .filter((key) => key.startsWith(`${date}|`))
    .map((key) => key.split("|")[1]);
  return VIRTUAL_TIMES
    .filter((time) =>
      futureChileSlot(date, time, now) &&
      !taken.includes(time) &&
      !taken.some((other) => slotsOverlap(other, time)))
    .map((time) => `${date}|${time}`);
}

export function standardWeekSlots(available: string[], blocked: string[], occupied: string[], now = new Date()) {
  const today = now.toLocaleDateString("en-CA", { timeZone: "America/Santiago" });
  const slots: string[] = [];
  for (let offset = 0; offset < 7; offset++) {
    // Calendar days at noon UTC avoid DST and host timezone changes.
    const day = new Date(today + "T12:00:00Z");
    day.setUTCDate(day.getUTCDate() + offset);
    if (day.getUTCDay() === 0) continue;
    const date = day.toISOString().slice(0, 10);
    if (blocked.includes(date)) continue;
    slots.push(...standardSlotsForDate(date, available, occupied, now));
  }
  return slots;
}

export async function saveSlotBatch(slots: string[], save: (slot: string) => Promise<boolean>) {
  let saved = 0, failed = 0;
  for (const slot of new Set(slots)) {
    try { if (await save(slot)) saved++; else failed++; }
    catch { failed++; }
  }
  return { saved, failed };
}
