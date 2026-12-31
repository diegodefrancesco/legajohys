import { NoExiste } from '@/componentes/estados/no-existe';
import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';

export default function PaginaQueNoExiste() {
  return (
    <MarcoSinEncabezado>
      <NoExiste pantallaEntera />
    </MarcoSinEncabezado>
  );
}
