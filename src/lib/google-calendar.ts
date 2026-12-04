import "server-only";
import { createHash } from "node:crypto";
import { google, type calendar_v3 } from "googleapis";
import { getServerDatabase } from "@/lib/server-db";
import { CLINIC } from "@/lib/clinic";
import { resolveSiteUrl } from "@/lib/site";
import {
  getDoctorGoogleCredentials,
  saveDoctorGoogleCredentials,
} from "@/lib/google-tokens-store";

// Parámetros de conexión Google Cloud / Google Calendar API
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || "";
const RAW_APP_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.NODE_ENV === "production" ? resolveSiteUrl() : "http://localhost:3000");
const APP_URL = RAW_APP_URL.replace(/\/+$/, "");
const REDIRECT_URI = `${APP_URL}/api/auth/google/callback`;
const CALENDAR_TIMEOUT_MS = 15_000;

export function getOAuth2Client(customRedirectUri?: string) {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return null;
  }
  const uri = customRedirectUri || REDIRECT_URI;
  return new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, uri);
}

// 1. Generar URL de autorización para que un doctor vincule su Google Calendar
export function getDoctorGoogleAuthUrl(
  doctorId: string,
  redirectUri?: string,
): string | null {
  const oauth2Client = getOAuth2Client(redirectUri);
  if (!oauth2Client) return null;

  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    include_granted_scopes: true,
    prompt: "consent", // Obliga a Google a devolver refresh_token
    scope: [
      "https://www.googleapis.com/auth/calendar.events",
      "https://www.googleapis.com/auth/userinfo.email",
    ],
    state: doctorId,
  });
}

// 2. Intercambiar código de Google OAuth por refresh_token y asociarlo al doctor
export async function exchangeCodeAndSaveDoctorTokens(
  code: string,
  doctorId: string,
  redirectUri?: string,
) {
  const oauth2Client = getOAuth2Client(redirectUri);
  if (!oauth2Client)
    throw new Error("Credenciales de Google OAuth no configuradas");

  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);

  // Obtener email de Google del doctor
  const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
  const userInfo = await oauth2.userinfo.get();
  const googleEmail = userInfo.data.email || "";

  const { data: doctor, error: profileError } = await getServerDatabase()
    .from("doctores")
    .select("nombre")
    .eq("id", doctorId)
    .eq("activo", true)
    .maybeSingle();
  if (profileError || !doctor)
    throw new Error("Perfil profesional no disponible.");
  const doctorName = doctor.nombre;

  // Guardar exclusivamente en la tabla privada del profesional asignado.
  await saveDoctorGoogleCredentials(doctorId, {
    email: googleEmail,
    refreshToken: tokens.refresh_token || undefined,
    doctorName,
  });

  return { doctorId, doctorName, googleEmail };
}

// Formatear fechas ISO para Google Calendar (Chile Continental America/Santiago)
function formatChileDateTime(fecha: string, hora: string) {
  const cleanHour = String(hora).slice(0, 5);
  const [year, month, day] = fecha.split("-").map(Number);
  const [h, m] = cleanHour.split(":").map(Number);
  const end = new Date(Date.UTC(year, month - 1, day, h, m + 15));
  const endDate = `${end.getUTCFullYear()}-${String(end.getUTCMonth() + 1).padStart(2, "0")}-${String(end.getUTCDate()).padStart(2, "0")}`;
  const endHour = `${String(end.getUTCHours()).padStart(2, "0")}:${String(end.getUTCMinutes()).padStart(2, "0")}`;

  const startIso = `${fecha}T${cleanHour}:00`;
  const endIso = `${endDate}T${endHour}:00`;

  return { startIso, endIso, cleanHour, endDate, endHour };
}

function eventMeetLink(event: calendar_v3.Schema$Event) {
  return event.hangoutLink || event.conferenceData?.entryPoints?.find(
    (entry) => entry.entryPointType === "video",
  )?.uri || "";
}

function matchesChileTime(value: string | null | undefined, localTime: string) {
  if (!value || !Number.isFinite(Date.parse(value))) return false;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}:00` === localTime;
}

// 3. Crear evento en Google Calendar y sala Google Meet con el doctor asignado (RF-13 & RF-16)
export async function createGoogleAppointmentEvent(params: {
  codigo: string;
  fecha: string;
  hora: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  doctorId?: string | null;
  comfortProfile?: Record<string, unknown>;
  managementToken?: string;
}) {
  const {
    codigo,
    fecha,
    hora,
    patientName,
    patientEmail,
    patientPhone,
    doctorId,
    comfortProfile,
    managementToken,
  } = params;
  const { startIso, endIso } = formatChileDateTime(fecha, hora);

  // Never choose another doctor's calendar for an unassigned appointment.
  const credentials = doctorId
    ? await getDoctorGoogleCredentials(doctorId)
    : null;
  const doctorName = credentials?.doctorName || "Profesional CADO";
  const doctorEmail = credentials?.email || "";

  const defaultMeetLink = "";

  // 2. Si hay credenciales de Google OAuth activas con refresh_token
  if (credentials?.refreshToken && GOOGLE_CLIENT_ID) {
    try {
      const oauth2Client = getOAuth2Client();
      if (oauth2Client) {
        oauth2Client.setCredentials({
          refresh_token: credentials.refreshToken,
        });
        const calendar = google.calendar({ version: "v3", auth: oauth2Client });

        const calendarResponse = await calendar.events
          .insert({
            calendarId: "primary",
            conferenceDataVersion: 1,
            sendUpdates: "all", // Notifica automáticamente por email tanto al paciente como al doctor
            requestBody: {
              id: googleEventId(codigo),
              summary: `Orientación Telemática CADO · ${patientName} (${codigo})`,
              description: [
                `Orientación Odontológica Inicial de 15 minutos en CADO Odontología.`,
                `Paciente: ${patientName} (${patientPhone} - ${patientEmail})`,
                `Profesional: ${doctorName}`,
                `Código de Reserva: ${codigo}`,
                ``,
                `Preferencias de Confort del Paciente:`,
                comfortProfile?.jawBreaks
                  ? `• Solicita pausas para descanso mandibular`
                  : null,
                comfortProfile?.handSignalPledge
                  ? `• Señal manual de parada acordada`
                  : null,
                comfortProfile?.companionAllowed
                  ? `• Asistirá con acompañante`
                  : null,
                ``,
                `Enlace de autogestión/cancelación: ${APP_URL}/gestionar#token=${managementToken || ""}`,
                CLINIC.address,
              ]
                .filter(Boolean)
                .join("\n"),
              start: {
                dateTime: startIso,
                timeZone: "America/Santiago",
              },
              end: {
                dateTime: endIso,
                timeZone: "America/Santiago",
              },
              attendees: [
                ...(patientEmail ? [{ email: patientEmail, displayName: patientName }] : []),
                ...(doctorEmail
                  ? [{
                      email: doctorEmail,
                      displayName: doctorName,
                      responseStatus: "accepted",
                    }]
                  : []),
              ],
              conferenceData: {
                createRequest: {
                  requestId: googleEventId(codigo),
                  conferenceSolutionKey: { type: "hangoutsMeet" },
                },
              },
              reminders: {
                useDefault: false,
                overrides: [
                  { method: "popup", minutes: 15 },
                  { method: "email", minutes: 60 },
                ],
              },
            },
          }, { timeout: CALENDAR_TIMEOUT_MS })
          .catch(async (error: { code?: number }) => {
            if (Number(error.code) !== 409) throw error;
            const existing = await calendar.events.get({
              calendarId: "primary",
              eventId: googleEventId(codigo),
            }, { timeout: CALENDAR_TIMEOUT_MS });
            if (existing.data.status === "cancelled")
              throw new Error("El evento de Google fue cancelado; requiere revisión profesional.");
            const request = existing.data.conferenceData?.createRequest;
            // A pending conference must finish before issuing another request.
            const renewConference = !eventMeetLink(existing.data) && request?.status?.statusCode !== "pending";
            const wrongTime = !matchesChileTime(existing.data.start?.dateTime, startIso) ||
              !matchesChileTime(existing.data.end?.dateTime, endIso);
            if (!wrongTime && !renewConference) return existing;
            return calendar.events.patch({
              calendarId: "primary",
              eventId: googleEventId(codigo),
              conferenceDataVersion: 1,
              sendUpdates: "all",
              requestBody: {
                start: { dateTime: startIso, timeZone: "America/Santiago" },
                end: { dateTime: endIso, timeZone: "America/Santiago" },
                ...(renewConference ? { conferenceData: { createRequest: {
                  requestId: googleEventId(`${codigo}:${request?.requestId || ""}:retry`),
                  conferenceSolutionKey: { type: "hangoutsMeet" },
                } } } : {}),
              },
            }, { timeout: CALENDAR_TIMEOUT_MS });
          });

        const createdEvent = calendarResponse.data;
        const officialMeetLink = eventMeetLink(createdEvent);

        return {
          ok: true,
          source: "google_calendar_api",
          eventId: createdEvent.id || null,
          meetLink: officialMeetLink,
          doctorName,
          status: createdEvent.id && officialMeetLink ? "Sincronizado" : "Pendiente_Reintento",
        };
      }
    } catch {
      // calendar-sync.ts owns sanitized retry auditing; never persist raw provider errors.
      return {
        ok: false,
        source: "resilient_fallback_meet",
        eventId: null,
        meetLink: defaultMeetLink,
        doctorName,
        status: "Pendiente_Reintento",
      };
    }
  }

  // Fallback seguro si ningún doctor ha vinculado aún Google Calendar
  return {
    ok: true,
    source: "not_connected",
    eventId: null,
    meetLink: defaultMeetLink,
    doctorName,
    status: "Pendiente_Reintento",
  };
}

// 4. Reprogramar evento en Google Calendar
export async function rescheduleGoogleAppointmentEvent(params: {
  eventId?: string | null;
  doctorId?: string | null;
  nuevaFecha: string;
  nuevaHora: string;
}) {
  const { eventId, doctorId, nuevaFecha, nuevaHora } = params;
  if (!eventId || !GOOGLE_CLIENT_ID) {
    return { ok: false, reason: "no_event_or_creds" };
  }

  try {
    const credentials = doctorId
      ? await getDoctorGoogleCredentials(doctorId)
      : null;

    if (!credentials?.refreshToken)
      return { ok: false, reason: "doctor_not_connected" };

    const oauth2Client = getOAuth2Client();
    if (!oauth2Client) return { ok: false };
    oauth2Client.setCredentials({ refresh_token: credentials.refreshToken });

    const calendar = google.calendar({ version: "v3", auth: oauth2Client });
    const { startIso, endIso } = formatChileDateTime(nuevaFecha, nuevaHora);

    const response = await calendar.events.patch({
      calendarId: "primary",
      eventId,
      conferenceDataVersion: 1,
      sendUpdates: "all",
      requestBody: {
        start: { dateTime: startIso, timeZone: "America/Santiago" },
        end: { dateTime: endIso, timeZone: "America/Santiago" },
      },
    }, { timeout: CALENDAR_TIMEOUT_MS });

    const meetLink = eventMeetLink(response.data);
    return {
      ok: true, eventId: response.data.id || eventId, meetLink,
      status: meetLink && response.data.status !== "cancelled" ? "Sincronizado" : "Pendiente_Reintento",
    };
  } catch {
    console.warn("[rescheduleGoogleAppointmentEvent] Error al reprogramar evento en Google Calendar.");
    return { ok: false };
  }
}

// 5. Cancelar evento en Google Calendar
export async function cancelGoogleAppointmentEvent(params: {
  eventId?: string | null;
  doctorId?: string | null;
  reason?: string;
}) {
  const { eventId, doctorId } = params;
  if (!eventId || !GOOGLE_CLIENT_ID) {
    return { ok: false, reason: "no_event_or_creds" };
  }

  try {
    const credentials = doctorId
      ? await getDoctorGoogleCredentials(doctorId)
      : null;

    if (!credentials?.refreshToken)
      return { ok: false, reason: "doctor_not_connected" };

    const oauth2Client = getOAuth2Client();
    if (!oauth2Client) return { ok: false };
    oauth2Client.setCredentials({ refresh_token: credentials.refreshToken });

    const calendar = google.calendar({ version: "v3", auth: oauth2Client });
    await calendar.events.delete({
      calendarId: "primary",
      eventId,
      sendUpdates: "all", // Notifica la cancelación a paciente y doctor
    }, { timeout: CALENDAR_TIMEOUT_MS });

    return { ok: true };
  } catch (err) {
    if (
      typeof err === "object" &&
      err &&
      "code" in err &&
      [404, 410].includes(Number(err.code))
    )
      return { ok: true };
    console.warn("[cancelGoogleAppointmentEvent] Error al cancelar evento en Google Calendar.");
    return { ok: false };
  }
}

// 6. Generar URL de un solo clic para añadir a Google Calendar del paciente o doctor
export function generateDirectGoogleCalendarUrl(params: {
  codigo: string;
  fecha: string;
  hora: string;
  patientName: string;
  meetLink: string;
  doctorName?: string;
  comfortNotes?: string;
}): string {
  const {
    codigo,
    fecha,
    hora,
    patientName,
    meetLink,
    doctorName = "Profesional CADO",
    comfortNotes = "",
  } = params;
  const { cleanHour, endDate, endHour } = formatChileDateTime(fecha, hora);
  const startCompact = `${fecha.replace(/-/g, "")}T${cleanHour.replace(":", "")}00`;
  const endCompact = `${endDate.replace(/-/g, "")}T${endHour.replace(":", "")}00`;
  const datesParam = `${startCompact}/${endCompact}`;

  const title = encodeURIComponent(
    `Orientación Odontológica CADO · ${patientName} (${codigo})`,
  );
  const details = encodeURIComponent(
    `Orientación telemática de 15 minutos en CADO Odontología.\n` +
      `Profesional: ${doctorName}\n` +
      `Paciente: ${patientName}\n` +
      `Sala Google Meet: ${meetLink}\n` +
      (comfortNotes ? `Preferencias de confort: ${comfortNotes}\n` : "") +
      `Gestión de cita: ${APP_URL}/gestionar\n\n` +
      `${CLINIC.address} · Tel/WhatsApp: ${CLINIC.phones[0].display}`,
  );
  const location = encodeURIComponent(meetLink);

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${datesParam}&details=${details}&location=${location}&ctz=America/Santiago`;
}

// 7. Generar archivo iCalendar (.ics) descargable
export function generateIcsCalendarContent(params: {
  codigo: string;
  fecha: string;
  hora: string;
  patientName: string;
  meetLink: string;
  doctorName?: string;
}): string {
  const {
    codigo,
    fecha,
    hora,
    patientName,
    meetLink,
    doctorName = "Profesional CADO",
  } = params;
  const start = new Date(fecha + "T" + String(hora).slice(0, 5) + ":00Z");
  const end = new Date(start.getTime() + 15 * 60 * 1000);
  const stamp = (date: Date) =>
    date.toISOString().replace(/[-:]/g, "").slice(0, 15);
  const startStamp = stamp(start),
    endStamp = stamp(end);
  const escape = (value: string) =>
    String(value)
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,");
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//CADO Odontologia//Orientacion Telematica v1.0//ES",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VTIMEZONE",
      "TZID:America/Santiago",
      "BEGIN:STANDARD",
      "DTSTART:19700405T000000",
      "RRULE:FREQ=YEARLY;BYMONTH=4;BYDAY=1SU",
      "TZOFFSETFROM:-0300",
      "TZOFFSETTO:-0400",
      "TZNAME:CLT",
      "END:STANDARD",
      "BEGIN:DAYLIGHT",
      "DTSTART:19700906T000000",
      "RRULE:FREQ=YEARLY;BYMONTH=9;BYDAY=1SU",
      "TZOFFSETFROM:-0400",
      "TZOFFSETTO:-0300",
      "TZNAME:CLST",
      "END:DAYLIGHT",
      "END:VTIMEZONE",
      "BEGIN:VEVENT",
      `UID:${escape(codigo)}@cado.cl`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
      `DTSTART;TZID=America/Santiago:${startStamp}`,
      `DTEND;TZID=America/Santiago:${endStamp}`,
      `SUMMARY:${escape("Orientación Odontológica CADO - " + patientName)}`,
      `DESCRIPTION:${escape("Orientación virtual de 15 min con " + doctorName + ". Sala Meet: " + meetLink)}`,
      `LOCATION:${escape(meetLink)}`,
      "STATUS:CONFIRMED",
      "BEGIN:VALARM",
      "TRIGGER:-PT15M",
      "ACTION:DISPLAY",
      "DESCRIPTION:Recordatorio orientación CADO en 15 minutos",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .map((line) => {
        const pieces: string[] = [];
        let part = "";
        for (const char of line) {
          if (Buffer.byteLength(part + char, "utf8") > 73) {
            pieces.push(part);
            part = " " + char;
          } else part += char;
        }
        pieces.push(part);
        return pieces.join("\r\n");
      })
      .join("\r\n") + "\r\n"
  );
}

export function googleEventId(code: string) {
  return createHash("sha256").update(code).digest("hex");
}
