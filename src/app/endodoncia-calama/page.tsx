import { publicMetadata } from '@/lib/seo';
import { ClinicalPage } from '@/components/ClinicalPage';

export const metadata = publicMetadata({ path: '/endodoncia-calama', title: 'Endodoncia y tratamientos de conducto en Calama', description: 'Evaluación y tratamiento del dolor dental y tejido pulpar en CADO Calama. Endodoncia orientada a preservar tus dientes naturales.' });
export default function Page() {
  return <ClinicalPage
    title="Endodoncia Mecanizada y dolor dental complejo en Calama"
    eyebrow="Endodoncia Mecanizada · Preservación dental"
    intro="Tratamiento mecanizado del tejido pulpar infectado o inflamado para abordar las infecciones internas del diente con mayor agilidad, precisión y conservar tus piezas naturales."
    image="/brand/endodoncia-mecanizada-cado-calama.webp"
    imageAlt="Modelo anatómico de conductos radiculares y radiografía panorámica para endodoncia mecanizada en CADO Calama"
    specialist={{ name: 'Dr. Óscar Albanés Hidalgo', role: 'Especialista en Endodoncia · Registro SIS', href: '/equipo/dr-oscar-albanes-hidalgo' }}
    whatsappTopic="un tratamiento de Endodoncia"
    sections={[
      { title: 'Comprender el origen de la molestia', text: 'La evaluación clínica y los exámenes que indique el profesional permiten estudiar el estado del diente y definir si corresponde un tratamiento de conducto.' },
      { title: 'Preservar tus dientes naturales', text: 'La endodoncia trata el interior del diente cuando su tejido pulpar está afectado. El profesional te explicará el procedimiento, sus alternativas y la restauración posterior que corresponda a tu caso.' },
      { title: 'Precisión y explicación en cada paso', text: 'Combinamos diagnóstico y planificación con una conversación clara sobre tu atención. Puedes plantear dudas y acordar pausas durante el procedimiento.' },
      { title: 'Cuando necesitas atención prioritaria', text: 'Si tienes dolor dental intenso o una molestia que empeora, contacta a CADO para coordinar una evaluación. En nuestra página de urgencias encontrarás los canales de contacto y las señales de alarma.' },
    ]}
  />;
}
