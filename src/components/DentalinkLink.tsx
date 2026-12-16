import { ArrowUpRight, MessageCircle } from "lucide-react";
import { whatsappUrl } from "@/lib/clinic";

function configuredUrl() {
  try {
    const value = new URL(process.env.NEXT_PUBLIC_DENTALINK_URL || "");
    if (value.protocol === "https:" && !value.username && !value.password) return value.href;
  } catch {}
  return null;
}
export function DentalinkLink({
  label,
  compact = false,
  primary = false,
  phone,
  fullWidth = false,
}: {
  label?: string;
  compact?: boolean;
  primary?: boolean;
  phone?: string;
  fullWidth?: boolean;
}) {
  const url = configuredUrl();
  const whatsapp = whatsappUrl(
    "Hola, les escribo desde la web de CADO Calama porque me gustaría coordinar una evaluación presencial.",
    phone,
  );
  // En modo compacto la nota va debajo del botón: así el botón queda a la misma
  // altura que los botones vecinos cuando se muestran en una fila.
  const compactNote = <p className="text-xs leading-6 text-[#665D66]">{url
    ? "Agenda externa en Dentalink · abre otra pestaña."
    : "Coordinación presencial por WhatsApp."}</p>;
  return <div className={(fullWidth ? "w-full " : "max-w-md ") + "space-y-2 text-sm"}>
    {!compact && <p className="text-xs leading-6 text-[#665D66]">{url
      ? "La reserva presencial se realiza en Dentalink. El enlace abre su agenda externa en otra pestaña."
      : "La agenda presencial en línea aún no está habilitada. Coordina tu consulta con CADO por WhatsApp."}</p>}
    <a href={url || whatsapp} target="_blank" rel="noopener noreferrer"
      className={'material-button text-sm font-semibold ' + (fullWidth ? 'w-full ' : '') + (primary ? 'btn-cado-primary' : 'btn-cado-secondary')}>
      {url ? <><span>{label || 'Continuar a Dentalink'}</span><ArrowUpRight size={16} aria-hidden="true" /></> : <><MessageCircle size={16} aria-hidden="true" /><span>{label || 'Coordinar por WhatsApp'}</span></>}
      <span className="sr-only"> (sitio externo, abre otra pestaña)</span>
    </a>
    {compact && compactNote}
    {url && <p className="text-xs leading-6 text-[#665D66]">Si la agenda no funciona, puedes <a href={whatsapp}
      target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-[#8A3D7D] underline">
      Coordinar por WhatsApp<span className="sr-only"> (sitio externo, abre otra pestaña)</span>
    </a>.</p>}
  </div>;
}
