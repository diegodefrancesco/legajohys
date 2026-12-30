import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Sin el encabezado que dice con qué está hecha la aplicación.
  poweredByHeader: false,
  // Que Next.js no escriba archivos por su cuenta en la carpeta del proyecto.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
