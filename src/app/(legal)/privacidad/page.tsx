import { CLINIC } from '@/lib/clinic';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  path: '/privacidad',
  title: 'Política de privacidad',
  description: 'Cómo CADO Odontología usa y protege los datos del portal, las reservas SAV y la vinculación profesional con Google Calendar y Google Meet.',
});

export default function PrivacidadPage() {
  return (
    <>
      <header className="space-y-3 border-b border-[#E2E7E7] pb-6">
        <h1 className="font-title text-4xl font-semibold sm:text-5xl">Política de privacidad</h1>
        <p className="text-sm">Actualizada el 4 de diciembre de 2026</p>
        <p>Esta política describe cómo <strong>CADO Odontología</strong> ({CLINIC.fullName}, disponible en <a href="https://www.cadocalama.cl">www.cadocalama.cl</a>) recopila, utiliza y protege los datos en su portal de Calama. Para consultas de privacidad o soporte, escribe a <a href={`mailto:${CLINIC.supportEmail}`}>{CLINIC.supportEmail}</a>.</p>
      </header>

      <section>
        <h2 className="font-title text-2xl font-semibold">Datos y finalidades de la reserva</h2>
        <p>Al reservar una Sesión de Acercamiento Virtual (SAV), CADO Odontología recibe tu nombre completo, RUT, correo electrónico, teléfono y horario elegido. Si completas la encuesta TES o el relato opcional, también recibe tus respuestas y preferencias de atención. CADO Odontología usa estos datos exclusivamente para gestionar la reserva, confirmar, reprogramar o cancelar el horario, comunicarse contigo y ayudar al profesional asignado a preparar la sesión.</p>
        <p>Solo el equipo clínico autorizado puede consultar los registros que necesita para coordinar la atención. El sitio guarda una referencia temporal en el navegador para recuperar una confirmación ante un corte de red y utiliza cookies técnicas seguras para la sesión profesional y la vinculación con Google.</p>
      </section>

      <section>
        <h2 className="font-title text-2xl font-semibold">Google Calendar y Google Meet</h2>
        <p>La integración con Google es exclusiva para profesionales autorizados de CADO Odontología dentro del portal privado; los pacientes nunca inician sesión con Google. Cada profesional autoriza voluntariamente su propia cuenta de Google desde la intranet utilizando únicamente dos alcances:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>https://www.googleapis.com/auth/userinfo.email:</strong> se utiliza únicamente para obtener y mostrar en el panel profesional la dirección de correo de Google vinculada.</li>
          <li><strong>https://www.googleapis.com/auth/calendar.events:</strong> se utiliza exclusivamente para crear, consultar, actualizar (reprogramar) y cancelar los eventos de orientaciones virtuales de CADO Odontología en el calendario principal del profesional, generar automáticamente el enlace de Google Meet y enviar invitaciones o actualizaciones a los asistentes.</li>
        </ul>
        <p>Una invitación de cita puede incluir nombre y datos de contacto del paciente, horario, código de reserva, preferencias de atención indicadas, enlace de Google Meet y enlace privado de autogestión. Google procesa esos datos para prestar Calendar y Meet y los pone a disposición del organizador y los invitados según la configuración del evento.</p>
        <p><strong>Uso limitado y protección de datos de Google:</strong> CADO Odontología protege los datos en tránsito mediante cifrado HTTPS/TLS y almacena las credenciales de renovación en servidores con acceso restringido y aislado por profesional, sin leer ni almacenar otros eventos personales del calendario ni compartir credenciales con terceros. El uso y la transferencia por parte de CADO Odontología de la información recibida de las APIs de Google cumple con la <a href="https://developers.google.com/terms/api-services-user-data-policy">Política de datos de usuarios de los servicios de API de Google</a> (<em>Google API Services User Data Policy</em>), incluidos los requisitos de <strong>Uso Limitado</strong> (<em>Limited Use</em>).</p>
        <p>CADO Odontología no vende datos de usuarios de Google, no los utiliza con fines publicitarios ni de perfilamiento comercial, y <strong>no utiliza datos obtenidos a través de las APIs de Google Workspace para desarrollar, mejorar o entrenar modelos generalizados de inteligencia artificial (IA) o aprendizaje automático (ML)</strong>.</p>
        <p><strong>Revocación y eliminación de la conexión:</strong> el profesional puede desvincular su cuenta en cualquier momento desde la intranet (pestaña Integraciones) para eliminar inmediatamente las credenciales guardadas por CADO Odontología, y también puede revocar el acceso directamente desde <a href="https://myaccount.google.com/connections">las conexiones de su cuenta de Google</a>. Los eventos ya creados permanecen bajo control del titular en su Google Calendar.</p>
      </section>

      <section>
        <h2 className="font-title text-2xl font-semibold">Proveedores y canales externos</h2>
        <p>CADO Odontología utiliza Vercel para alojar el portal y Supabase para almacenar los registros de reservas y gestionar la autenticación del equipo profesional. Google proporciona los servicios de calendario, videollamadas y mapa integrado. Al abrir WhatsApp, una agenda externa o un portal de pago, el servicio externo procesa la información conforme a sus propias políticas.</p>
      </section>

      <section>
        <h2 className="font-title text-2xl font-semibold">Conservación, seguridad y solicitudes</h2>
        <p>Las reservas y los registros clínicos de coordinación se conservan únicamente durante el tiempo necesario para prestar la atención y cumplir obligaciones legales aplicables. Puedes consultar el plazo de conservación o solicitar acceso, rectificación o eliminación de tus datos escribiendo a <a href={`mailto:${CLINIC.supportEmail}`}>{CLINIC.supportEmail}</a>, indicando tu medio de contacto y, si lo tienes, tu código de reserva. Trata el enlace privado de autogestión como una credencial personal y conserva su acceso para ti.</p>
        <p>CADO Odontología · {CLINIC.fullName} · {CLINIC.address}.</p>
      </section>
    </>
  );
}
