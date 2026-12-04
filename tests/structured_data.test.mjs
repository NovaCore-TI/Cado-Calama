import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTs } from './helpers/load-ts.mjs';

// RF-28 · SEO local: ficha del negocio en Calama y de cada profesional, sin datos inventados.
const sd = loadTs('src/lib/structured-data.ts');
const { publicPageLabels } = loadTs('src/lib/public-pages.ts');
const plain = (value) => JSON.parse(JSON.stringify(value));
const SITE = 'https://cadocalama.cl';

test('La ficha de la clínica describe el negocio local de Calama', () => {
  const clinic = plain(sd.clinicStructuredData());
  assert.deepEqual(clinic['@type'], ['Dentist', 'MedicalClinic', 'LocalBusiness']);
  assert.equal(clinic.address.addressLocality, 'Calama');
  assert.equal(clinic.address.streetAddress, 'Vivar #1580, Oficina 203, Edificio Espacio Parque');
  assert.equal(clinic.areaServed.name, 'Calama');
  assert.equal(clinic.geo.latitude, -22.4637181);
  // Sin reseñas, calificaciones ni horarios que el sitio no respalda.
  for (const key of ['aggregateRating', 'review', 'openingHours', 'openingHoursSpecification', 'priceRange']) assert.equal(key in clinic, false, key);
});

test('Servicios y profesionales enlazan a páginas que existen en el sitio', () => {
  const clinic = plain(sd.clinicStructuredData());
  const urls = [...clinic.availableService, ...clinic.employee].map((item) => item.url.replace(SITE, ''));
  assert.equal(clinic.employee.length, 3);
  for (const path of urls) assert.ok(path in publicPageLabels, path);
});

test('Cada profesional queda vinculado a la clínica con el mismo identificador', () => {
  const clinic = plain(sd.clinicStructuredData());
  for (const dentist of clinic.employee) {
    const person = plain(sd.dentistStructuredData(dentist.url.split('/').pop(), { description: 'Descripción de prueba.' }));
    assert.equal(person['@id'], dentist['@id']);
    assert.equal(person.worksFor['@id'], clinic['@id']);
    assert.equal(person.address.addressLocality, 'Calama');
  }
  assert.equal(clinic.founder['@id'], SITE + '/equipo/dr-javier-beiza#persona');
});

test('Los perfiles del Dr. Juan Cruz y del Dr. Óscar publican su ficha', () => {
  const { DoctorProfile, profiles } = loadTs('src/components/DoctorProfile.tsx');
  for (const [profile, name, topic] of [[profiles.juan, 'Dr. Juan Cruz Mandiola', 'Bruxismo'], [profiles.oscar, 'Dr. Óscar Albanés Hidalgo', 'Endodoncia']]) {
    const html = renderToStaticMarkup(React.createElement(DoctorProfile, { profile }));
    const json = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.equal(json.name, name);
    assert.ok(json.knowsAbout.includes(topic));
    assert.equal(json.worksFor['@id'], SITE + '/#clinica');
  }
});

test('Los metadatos del sitio acreditan a NovaCore sin la mención académica', () => {
  const { metadata } = loadTs('src/app/layout.tsx', {
    './globals.css': {}, 'next/headers': { headers: async () => new Map() },
    '@/components/SiteShell': { SiteShell: () => null }, '@/context/CadoBoundary': { CadoBoundary: () => null }, '@/components/Footer': { Footer: () => null },
  });
  assert.equal(metadata.creator, 'NovaCore');
  assert.ok(metadata.authors.some((author) => author.name === 'NovaCore' && author.url === 'https://github.com/NovaCore-TI'));
  assert.doesNotMatch(JSON.stringify(metadata), /INACAP/);
});

test('Google recibe el nombre del sitio y sus variantes de búsqueda en el dominio propio', () => {
  const site = plain(sd.websiteStructuredData());
  assert.equal(site['@type'], 'WebSite');
  assert.equal(site.name, 'CADO Odontología');
  assert.ok(site.alternateName.includes('CADO Calama'));
  assert.ok(site.alternateName.includes('CADO Odontología Calama'));
  assert.equal(site.url, 'https://cadocalama.cl/');
  assert.equal(plain(sd.clinicStructuredData()).url, 'https://cadocalama.cl');
});
