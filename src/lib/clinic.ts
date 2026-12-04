export const CLINIC = {
  name: 'CADO',
  fullName: 'CADO · Centro Avanzado de Dolor Orofacial',
  address: 'Vivar #1580, Oficina 203, Edificio Espacio Parque, Calama',
  streetAddress: 'Vivar #1580, Oficina 203, Edificio Espacio Parque',
  mapsUrl: 'https://share.google/SSCXxrZCIlUmu1tmX',
  directionsUrl: 'https://www.google.com/maps/place/CADO+odontolog%C3%ADa/@-22.4637181,-68.924545,17z/data=!3m1!4b1!4m6!3m5!1s0x96ac09672c61e807:0xa1a8dfcb9d8551e5!8m2!3d-22.4637181!4d-68.924545!16s%2Fg%2F11_0rmy7g0?hl=es-419',
  mapEmbedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3687.077597869358!2d-68.924545!3d-22.463718099999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x96ac09672c61e807%3A0xa1a8dfcb9d8551e5!2sCADO%20odontolog%C3%ADa!5e0!3m2!1ses-419!2scl!4v1796268410269!5m2!1ses-419!2scl',
  email: 'javierbeizaayala@gmail.com',
  supportEmail: 'cadocalama.ti@gmail.com',
  phones: [
    { name: 'Dr. Javier Beiza', display: '+56 9 4465 7815', number: '56944657815' },
    { name: 'Dr. Juan Cruz Mandiola', display: '+56 9 9229 5910', number: '56992295910' },
    { name: 'Dr. Óscar Albanés Hidalgo', display: '+56 9 8444 8523', number: '56984448523' },
  ],
} as const;

export function whatsappUrl(message?: string, number: string = CLINIC.phones[0].number) {
  return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

export const JAVIER_PROFILE = '/equipo/dr-javier-beiza';
export const TES_URL = '/agendar';
export const SAV_URL = '/agendar?step=3#sav';
