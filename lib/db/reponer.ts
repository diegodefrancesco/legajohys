import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { escapeIdentifier } from 'pg';
import { type DatosFicticios, datosFicticios } from '@/datos-ficticios';
import indice from '@/drizzle/meta/_journal.json';
import { revisarContrasena } from '../ingreso/contrasena';
import { type Entorno, esInstalacionDePrueba } from '../instalacion-de-prueba';
import { leerVariable } from '../variables';
import { type Cambio, cambiosAplicados, cambiosPendientes } from './cambios';
import { conCandado } from './candado';
import { conectar, ErrorDeLaBase, leerDireccion } from './conexion';
import { tablasDeLaBase } from './tablas-de-la-base';

/**
 * Vuelve al estado inicial: vacía todas las tablas y carga los datos ficticios, todo junto o
 * nada. Funciona solo en una instalación marcada como de prueba. Devuelve `false` si la
 * persona no confirmó.
 */
export async function reponerLosDatos({
  entorno,
  confirmar,
  datos = datosFicticios,
  cambios = indice.entries,
}: {
  entorno: Entorno;
  confirmar: (direccion: string) => Promise<boolean>;
  datos?: DatosFicticios[];
  cambios?: Cambio[];
}): Promise<boolean> {
  if (!esInstalacionDePrueba(entorno)) {
    throw new ErrorDeLaBase(
      'Esta instalación no está marcada como de prueba, y este comando borra todo. No se tocó nada.',
    );
  }
  const contrasena = leerVariable('CLAVE_DE_LOS_FICTICIOS', entorno);
  const problema = contrasena
    ? revisarContrasena(contrasena)
    : 'Falta, y es la contraseña de los usuarios ficticios.';
  if (problema) {
    throw new ErrorDeLaBase(
      `Revisá la variable CLAVE_DE_LOS_FICTICIOS. ${problema} No se tocó nada.`,
    );
  }
  const direccion = leerDireccion(entorno);
  if (!(await confirmar(direccion))) return false;

  const cliente = await conectar(direccion);
  try {
    await conCandado(cliente, async () => {
      const aplicados = await cambiosAplicados(cliente);
      if (aplicados === null || cambiosPendientes(cambios, aplicados).length > 0) {
        throw new ErrorDeLaBase('La base no está al día. No se tocó nada: actualizala primero.');
      }
      const tablas = (await tablasDeLaBase(cliente))
        // La cuenta de los cambios de la base no son datos: si se borra, no se puede actualizar.
        .filter(({ esquema }) => esquema !== 'drizzle')
        .map(({ esquema, nombre }) => `${escapeIdentifier(esquema)}.${escapeIdentifier(nombre)}`);
      // La transacción es de Drizzle, y no un «begin» suelto: así, si un grupo abre la suya,
      // queda adentro de esta en vez de confirmar el vaciado antes de tiempo.
      await drizzle(cliente).transaction(async (base) => {
        if (tablas.length > 0) {
          // El registro de actividad no se deja vaciar sin este permiso, que se va con la transacción.
          await base.execute(sql`select set_config('legajohys.vaciar_actividad', 'si', true)`);
          await base.execute(`truncate table ${tablas.join(', ')} restart identity`);
        }
        for (const grupo of datos) await grupo.cargar(base, contrasena);
      });
    });
    return true;
  } finally {
    await cliente.end().catch(() => {});
  }
}
