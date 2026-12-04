import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTs } from './helpers/load-ts.mjs';

test('El pie de página no enlaza al panel y acredita a NovaCore con su GitHub', () => {
  const { Footer } = loadTs('src/components/Footer.tsx', {
    'next/link': { __esModule: true, default: ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children) },
    'next/image': { __esModule: true, default: (props) => React.createElement('img', { alt: props.alt, src: String(props.src) }) },
  });
  const html = renderToStaticMarkup(React.createElement(Footer));
  // El doctor entra escribiendo /admin; el sitio público no lo anuncia.
  assert.doesNotMatch(html, /Acceso profesional/);
  assert.doesNotMatch(html, /href="\/admin/);
  assert.match(html, /Desarrollado por <a href="https:\/\/github.com\/NovaCore-TI" target="_blank" rel="noopener noreferrer"[^>]*>NovaCore/);
  assert.doesNotMatch(html, /Proyecto de Integración INACAP/);
});

test('El botón compacto de agenda queda arriba y su nota debajo, alineado con los botones vecinos', () => {
  const { DentalinkLink } = loadTs('src/components/DentalinkLink.tsx', {}, { NEXT_PUBLIC_DENTALINK_URL: '' });
  const compact = renderToStaticMarkup(React.createElement(DentalinkLink, { compact: true, primary: true, label: 'Agendar Evaluación Presencial' }));
  assert.ok(compact.indexOf('<a ') < compact.indexOf('Coordinación presencial por WhatsApp.'));
  // El modo normal mantiene la explicación antes del botón.
  const full = renderToStaticMarkup(React.createElement(DentalinkLink));
  assert.ok(full.indexOf('La agenda presencial en línea') < full.indexOf('<a '));
});
