import { redirect } from 'next/navigation';
import { NoExiste } from '@/componentes/estados/no-existe';
import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';
import { obtenerBase } from '@/lib/db/base';
import { hayUsuarios } from '@/lib/ingreso/usuarios';
import { variablesQueFaltan } from '@/lib/variables';

export default async function PaginaQueNoExiste() {
  if (await sinEstrenar()) redirect('/primer-acceso');
  return (
    <MarcoSinEncabezado>
      <NoExiste pantallaEntera />
    </MarcoSinEncabezado>
  );
}

/** Si todavía no hay ningún usuario. Si no se puede saber, esta pantalla anda igual. */
async function sinEstrenar(): Promise<boolean> {
  if (variablesQueFaltan().length > 0) return false;
  try {
    return !(await hayUsuarios(obtenerBase()));
  } catch {
    return false;
  }
}
