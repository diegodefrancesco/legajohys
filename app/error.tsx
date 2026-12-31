'use client';

import { ErrorAlCargar } from '@/componentes/estados/error';
import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';

/** Una falla inesperada. El motivo queda en el registro del servidor, y acá no se muestra. */
export default function PaginaConFalla({ retry }: { error: unknown; retry: () => void }) {
  return (
    <MarcoSinEncabezado>
      <ErrorAlCargar alReintentar={retry} pantallaEntera />
    </MarcoSinEncabezado>
  );
}
