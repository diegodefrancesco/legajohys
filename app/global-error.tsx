'use client';

import { ErrorAlCargar } from '@/componentes/estados/error';
import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';
import { ProveedorDeAvisos } from '@/componentes/piezas/avisos';
import { MODO_INICIAL, PALETA_INICIAL } from '@/lib/aspecto/paletas';
import './estilos/index.css';

/** Cuando falla hasta lo común a todas las pantallas: por eso arma la página entera. */
export default function FallaDeTodo({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="es-AR" data-paleta={PALETA_INICIAL} data-modo={MODO_INICIAL}>
      <body>
        <title>LegajoHYS</title>
        <ProveedorDeAvisos>
          <MarcoSinEncabezado>
            <ErrorAlCargar alReintentar={retry} pantallaEntera />
          </MarcoSinEncabezado>
        </ProveedorDeAvisos>
      </body>
    </html>
  );
}
