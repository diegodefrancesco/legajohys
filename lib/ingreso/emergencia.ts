import { eq } from 'drizzle-orm';
import { anotar } from '../actividad/anotar';
import { emprolijarCorreo, esCorreo } from '../correo/direccion';
import { type Base, obtenerBase } from '../db/base';
import { claves, emergenciasUsadas } from '../db/tablas';
import { esperarTurno } from '../db/turno';
import { nuevoId } from '../id';
import { claveDeEmergencia } from '../variables';
import { esLaDelHosting } from './clave-del-hosting';
import { revisarContrasena } from './contrasena';
import { sinContarDatos } from './falla';
import { abrirSesion, type CookieDeSesion, esLaClave, guardarClave } from './herramienta';
import type { Contexto, ErroresDe } from './ingresar';
import { type ConLimite, conLimite, destrabar } from './limite';
import { anotarIntento } from './lineas';
import { cerrarSesiones } from './sesiones';
import { nombreDeLaConsultora, nombreEntero, quienEs, usuarioDelCorreo } from './usuarios';

export type DatosDeEmergencia = { correo: string; clave: string; contrasena: string };
type Revisar = ErroresDe<keyof DatosDeEmergencia>;
type Adentro = { estado: 'bien'; resultado: CookieDeSesion };

/**
 * La salida de un propietario que olvidó su contraseña cuando tampoco anda el correo. La clave la
 * pone en el hosting, y sirve una sola vez. Con cualquier cosa que no sea, contesta lo mismo.
 */
export async function entrarConEmergencia(
  escritos: DatosDeEmergencia,
  { pedido, origen, base = obtenerBase(), entorno = process.env }: Contexto,
): Promise<
  | Exclude<ConLimite<never>, { estado: 'bien' }>
  | Adentro
  | Revisar
  /** La variable no está, o es muy corta. */
  | { estado: 'no-existe' }
> {
  const puesta = claveDeEmergencia(entorno);
  if (typeof puesta === 'string') return { estado: 'no-existe' };
  const correo = emprolijarCorreo(escritos.correo);
  const errores = {
    ...(!esCorreo(correo) && {
      correo: correo ? 'Ese correo no está bien escrito.' : 'Escribí tu correo.',
    }),
    ...(!escritos.clave.trim() && { clave: 'Escribí la clave.' }),
  };
  if (Object.keys(errores).length > 0) return { estado: 'revisar', errores };

  return sinContarDatos(async () => {
    const usuario = await usuarioDelCorreo(base, correo);
    const respuesta = await conLimite<Adentro | Revisar>(
      // Sobre la pantalla y no sobre el usuario: si no, quien lo frene le cerraría esta salida.
      { pedido, sobre: 'clave-de-emergencia', ip: origen.ip },
      {
        async comprobar(operacion) {
          const esEsa = esLaDelHosting(escritos.clave, puesta.clave);
          if (!esEsa || usuario?.rol !== 'propietario') return { buena: false };
          await esperarTurno(operacion, 'clave de emergencia');
          if (await yaSeUso(operacion, puesta.clave)) return { buena: false };

          const { contrasena } = escritos;
          const consultora = await nombreDeLaConsultora(operacion);
          const problema = revisarContrasena(contrasena, { ...usuario, consultora });
          if (problema) {
            return {
              buena: true,
              resultado: { estado: 'revisar', errores: { contrasena: problema } },
            };
          }

          const ahora = new Date();
          await operacion
            .update(claves)
            .set({ contrasena: await guardarClave(contrasena), cambiada: ahora })
            .where(eq(claves.usuarioId, usuario.id));
          await cerrarSesiones(usuario.id, {}, operacion);
          await destrabar(operacion, usuario.id);
          await operacion
            .insert(emergenciasUsadas)
            .values({ id: nuevoId(), clave: await guardarClave(puesta.clave), cuando: ahora });
          const cookie = await abrirSesion(operacion, { correo, contrasena }, { entorno, origen });
          if (!cookie) throw new Error('No pudo entrar con la contraseña nueva.');
          await anotar(
            { quien: quienEs(usuario), origen, pedido },
            { accion: 'entrar-con-emergencia' },
            operacion,
          );
          return { buena: true, resultado: { estado: 'bien', resultado: cookie } };
        },
        anotarElFallido: (operacion) =>
          anotarIntento(operacion, {
            usuario: usuario && { id: usuario.id, nombre: nombreEntero(usuario) },
            origen,
            pedido,
          }),
      },
      base,
    );
    return respuesta.estado === 'bien' ? respuesta.resultado : respuesta;
  });
}

async function yaSeUso(base: Base, clave: string): Promise<boolean> {
  for (const usada of await base.select().from(emergenciasUsadas)) {
    if (await esLaClave(usada.clave, clave)) return true;
  }
  return false;
}
