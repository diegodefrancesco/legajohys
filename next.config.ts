import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Sin el encabezado que dice con qué está hecha la aplicación.
  poweredByHeader: false,
  // Que Next.js no escriba archivos por su cuenta en la carpeta del proyecto.
  agentRules: false,
  // Al programar, su botón flotante suma una segunda barra de desplazamiento. Los errores se ven igual.
  devIndicators: false,
  experimental: {
    agentUpgrade: false,
    // Se entera de los cortes de conexión, sin consultar al servidor mientras todo anda.
    useOffline: true,
  },
  headers: async () => [
    {
      source: '/(.*)',
      headers: [
        // Que el navegador entre siempre por https, durante un año. Sin los subdominios: pueden ser
        // de otra cosa, y quien instala no siempre los maneja.
        { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        // Que el navegador no adivine de qué tipo es un archivo.
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        // Que a otro sitio no se le diga de qué pantalla se viene.
        { key: 'Referrer-Policy', value: 'same-origin' },
        // Que los buscadores no muestren ninguna página.
        { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
      ],
    },
  ],
};

export default nextConfig;
