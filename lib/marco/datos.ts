import type { Consultora, IconosDelEncabezado } from '@/componentes/marco/tipos';
import { obtenerBase } from '../db/base';
import { salir } from '../ingreso/salir';
import type { Ingresado } from '../ingreso/sesiones';
import { nombreDeLaConsultora, nombreEntero } from '../ingreso/usuarios';

/**
 * Lo que llevan el encabezado, el menú y el pie de toda pantalla con usuario, según quién es. Lo
 * que no le toca no se dibuja, y su pantalla lo comprueba igual.
 */
export async function datosDelMarco({
  usuario,
}: Ingresado): Promise<{ consultora: Consultora; iconos: IconosDelEncabezado }> {
  const esPropietario = usuario.rol === 'propietario';
  return {
    consultora: { nombre: (await nombreDeLaConsultora(obtenerBase())) ?? 'LegajoHYS' },
    iconos: {
      usuario: {
        nombre: nombreEntero(usuario),
        correo: usuario.correo,
        registro: esPropietario ? { href: '/registro-de-actividad' } : undefined,
        salir: { cerrar: salir },
      },
    },
  };
}
