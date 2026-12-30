import { Client } from 'pg';
import { DIRECCION_DE_LA_COMPUTADORA } from './computadora';

/**
 * Antes de borrar, dice qué base es y pide escribir su nombre. La de la computadora no lo
 * pide. Nunca muestra el usuario ni la clave.
 */
export async function confirmarLaBase(
  direccion: string,
  preguntar: (pregunta: string) => Promise<string>,
): Promise<boolean> {
  if (direccion === DIRECCION_DE_LA_COMPUTADORA) return true;

  // Se lo pregunta a quien se va a conectar: así muestra el servidor y la base verdaderos.
  const { host, database } = new Client({ connectionString: direccion });
  if (!database) return false;
  const respuesta = await preguntar(
    `Vas a borrar TODO lo que hay en esta base, y no se puede recuperar:\n\n` +
      `  Servidor: ${host}\n  Base:     ${database}\n\n` +
      `Para confirmar, escribí el nombre de la base: `,
  );
  return respuesta.trim() === database;
}
