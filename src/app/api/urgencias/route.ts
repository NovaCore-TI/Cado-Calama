import { NextRequest, NextResponse } from 'next/server';
import { getServerDatabase } from '@/lib/server-db';
import { accessFailure, AccessError, checkSameOrigin, readJsonBody } from '@/lib/doctor-auth';
import { CLINIC, whatsappUrl } from '@/lib/clinic';
import { enforcePublicRateLimit } from '@/lib/rate-limit';

// Backend de Urgencias Dentales, canales prioritarios y registro de derivación urgente
export async function GET() {
  const primary = CLINIC.phones[0];
  return NextResponse.json({
    ok: true,
    canalesPrioritarios: {
      telefonoDirecto: `+${primary.number}`,
      telHref: `tel:+${primary.number}`,
      whatsappPrioritario: whatsappUrl(
        'Hola Dr. Javier Beiza, le escribo desde la sección de Urgencias de CADO Calama. Presento una molestia dental aguda y necesito consultar disponibilidad.',
        primary.number,
      ),
      direccionClinica: CLINIC.address,
    },
    protocoloTriaje: [
      {
        nivel: 'Urgencia Odontológica Ambulatoria',
        sintomas: ['Dolor dental agudo que no cede con analgésicos', 'Fractura dental por golpe o caída', 'Infección o absceso localizado', 'Sangrado moderado post-exodoncia'],
        accion: 'Contactar por llamada directa o WhatsApp prioritario a CADO para evaluación en el día.',
      },
      {
        nivel: 'Emergencia Hospitalaria Inmediata',
        sintomas: ['Inflamación facial severa que dificulta respirar o tragar', 'Hemorragia abundante incontrolable', 'Traumatismo facial grave con pérdida de consciencia'],
        accion: 'Acudir inmediatamente al Servicio de Urgencia Hospitalaria más cercano en Calama.',
      },
    ],
  });
}

export async function POST(request: NextRequest) {
  try {
    checkSameOrigin(request);
    const body = await readJsonBody<{ canal?: unknown }>(request);
    if (typeof body.canal !== 'string' || !["whatsapp", "telefono"].includes(body.canal)) throw new AccessError(400, "Canal inválido.");
    await enforcePublicRateLimit(request, "urgencias", 20, 600);
    const { error } = await getServerDatabase().from("logs_auditoria").insert({
      accion: "CONTACTO_URGENCIA_" + body.canal.toUpperCase(), entidad: "urgencias",
      detalle: "Solicitud de apertura del canal; no acredita contacto ni atención.",
    });
    if (error) throw new AccessError(503, "No se pudo registrar la solicitud.");
    return NextResponse.json({ ok: true, event: "canal_solicitado" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return accessFailure(error); }
}
