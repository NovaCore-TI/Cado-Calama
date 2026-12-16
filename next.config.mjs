/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      {
        source: '/fonts/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/brand/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' },
        ],
      },
      ...['/admin/:path*', '/gestionar/:path*'].map(source => ({
        source,
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      })),
    ];
  },
  async redirects() {
    return [
      { source: '/cuestionario', destination: '/agendar', permanent: true },
      { source: '/test-confort', destination: '/agendar', permanent: true },
      { source: '/equipo-clinico', destination: '/equipo', permanent: true },
      { source: '/dr-javier-beiza-atencion-sin-miedo', destination: '/equipo/dr-javier-beiza', permanent: true },
      { source: '/equipo/juan', destination: '/equipo/dr-juan-cruz-mandiola', permanent: true },
      { source: '/equipo/oscar', destination: '/equipo/dr-oscar-albanes-hidalgo', permanent: true },
      { source: '/urgencias-dentales', destination: '/urgencias', permanent: true },
    ];
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2678400,
  },
  serverExternalPackages: ['pdfkit'],
  outputFileTracingIncludes: {
    '/api/recursos/**/*': ['./public/fonts/Poppins-*.ttf', './public/brand/image2.png'],
    '/recursos': ['./public/fonts/Poppins-*.ttf', './public/brand/image2.png'],
  },
};

export default nextConfig;
