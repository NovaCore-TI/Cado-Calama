// Datos estructurados (schema.org / JSON-LD) para el SEO local de CADO en Calama (RF-28).
// Google los usa para entender qué es el negocio, dónde está, quiénes atienden y qué
// servicios ofrece. Solo se declaran datos reales del sitio: sin reseñas ni horarios inventados.
import { CLINIC } from './clinic';
import { SITE_URL } from './site';

export const CLINIC_ID = `${SITE_URL}/#clinica`;

// Nombres con los que la gente busca la clínica en Google.
export const SITE_NAME = 'CADO Odontología';
export const SITE_ALTERNATE_NAMES = ['CADO Calama', 'CADO Odontología Calama', 'CADO - Centro Avanzado de Dolor Orofacial'];

/**
 * Nombre del sitio para los resultados de Google (va en la página de inicio).
 * Google usa WebSite.name y alternateName para mostrar "CADO Odontología" sobre el enlace.
 */
export function websiteStructuredData() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#sitio`,
    name: SITE_NAME,
    alternateName: SITE_ALTERNATE_NAMES,
    url: `${SITE_URL}/`,
    inLanguage: 'es-CL',
    publisher: { '@id': CLINIC_ID },
  };
}

const ADDRESS = {
  '@type': 'PostalAddress',
  streetAddress: CLINIC.streetAddress,
  addressLocality: 'Calama',
  addressRegion: 'Antofagasta',
  postalCode: '1390000',
  addressCountry: 'CL',
} as const;

const CALAMA = {
  '@type': 'City',
  name: 'Calama',
  containedInPlace: { '@type': 'AdministrativeArea', name: 'Región de Antofagasta' },
} as const;

// Profesionales con página propia en el sitio.
export const DENTISTS = [
  { slug: 'dr-javier-beiza', name: 'Dr. Javier Beiza Ayala', jobTitle: 'Cirujano Dentista', phone: CLINIC.phones[0].number },
  { slug: 'dr-juan-cruz-mandiola', name: 'Dr. Juan Cruz Mandiola', jobTitle: 'Cirujano Dentista · Especialista en TTM y Dolor Orofacial', phone: CLINIC.phones[1].number },
  { slug: 'dr-oscar-albanes-hidalgo', name: 'Dr. Óscar Albanés Hidalgo', jobTitle: 'Cirujano Dentista · Especialista en Endodoncia', phone: CLINIC.phones[2].number },
] as const;

const personId = (slug: string) => `${SITE_URL}/equipo/${slug}#persona`;

// Servicios con página propia, para que cada búsqueda local encuentre su página.
const SERVICES = [
  ['Urgencias dentales en Calama', '/urgencias'],
  ['Endodoncia y tratamientos de conducto', '/endodoncia-calama'],
  ['Evaluación del dolor orofacial', '/dolor-orofacial'],
  ['Tratamiento de TTM y bruxismo', '/trastornos-ttm-bruxismo'],
] as const;

/** Ficha del negocio local (Dentist + MedicalClinic + LocalBusiness), en todas las páginas. */
export function clinicStructuredData() {
  return {
    '@context': 'https://schema.org',
    '@type': ['Dentist', 'MedicalClinic', 'LocalBusiness'],
    '@id': CLINIC_ID,
    name: 'CADO - Centro Avanzado de Dolor Orofacial',
    alternateName: SITE_ALTERNATE_NAMES,
    description: 'Centro odontológico en Calama dedicado al dolor orofacial, urgencias dentales, endodoncia y TTM, con atención para pacientes con temor al dentista.',
    sameAs: [CLINIC.mapsUrl],
    hasMap: CLINIC.directionsUrl,
    image: `${SITE_URL}/brand/recepcion-acogida-cado-calama.webp`,
    logo: `${SITE_URL}/brand/image2.png`,
    telephone: `+${CLINIC.phones[0].number}`,
    email: CLINIC.email,
    url: SITE_URL,
    address: ADDRESS,
    geo: { '@type': 'GeoCoordinates', latitude: -22.4637181, longitude: -68.924545 },
    areaServed: CALAMA,
    medicalSpecialty: 'Dentistry',
    availableService: SERVICES.map(([name, path]) => ({ '@type': 'MedicalProcedure', name, url: SITE_URL + path })),
    contactPoint: CLINIC.phones.map((phone) => ({
      '@type': 'ContactPoint', telephone: `+${phone.number}`, contactType: 'Atención al paciente', availableLanguage: 'Spanish', areaServed: 'CL',
    })),
    founder: { '@type': 'Person', '@id': personId('dr-javier-beiza'), name: 'Dr. Javier Beiza Ayala' },
    employee: DENTISTS.map((d) => ({ '@type': 'Person', '@id': personId(d.slug), name: d.name, jobTitle: d.jobTitle, url: `${SITE_URL}/equipo/${d.slug}` })),
  };
}

/** Ficha de un profesional (Person) vinculada a la clínica, para su página de perfil. */
export function dentistStructuredData(
  slug: (typeof DENTISTS)[number]['slug'],
  extra: { description: string; image?: string; sameAs?: string[]; knowsAbout?: string[] },
) {
  const dentist = DENTISTS.find((d) => d.slug === slug)!;
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': personId(slug),
    name: dentist.name,
    jobTitle: dentist.jobTitle,
    url: `${SITE_URL}/equipo/${slug}`,
    ...(extra.image ? { image: extra.image } : {}),
    description: extra.description,
    ...(extra.knowsAbout?.length ? { knowsAbout: extra.knowsAbout } : {}),
    ...(extra.sameAs?.length ? { sameAs: extra.sameAs } : {}),
    worksFor: { '@id': CLINIC_ID },
    workLocation: { '@id': CLINIC_ID },
    address: ADDRESS,
    telephone: `+${dentist.phone}`,
  };
}
