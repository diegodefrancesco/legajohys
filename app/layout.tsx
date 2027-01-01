import type { Metadata } from 'next';
import { connection } from 'next/server';
import { ProveedorDeAvisos } from '@/componentes/piezas/avisos';
import { MODO_INICIAL, PALETA_INICIAL } from '@/lib/aspecto/paletas';
import './estilos/index.css';

export const metadata: Metadata = {
  title: 'LegajoHYS',
  // El nombre que propone el iPhone al agregarla a la pantalla de inicio.
  appleWebApp: { title: 'LegajoHYS' },
};

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  // Todo se arma en cada visita: el permiso para correr programas vale para una sola.
  await connection();
  return (
    <html lang="es-AR" data-paleta={PALETA_INICIAL} data-modo={MODO_INICIAL}>
      <body>
        <ProveedorDeAvisos>{children}</ProveedorDeAvisos>
      </body>
    </html>
  );
}
