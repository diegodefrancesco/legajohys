import { anotar } from '../actividad/anotar';
import { emprolijarCorreo, esCorreo } from '../correo/direccion';
import { type Base, obtenerBase } from '../db/base';
import type { Entorno } from '../instalacion-de-prueba';
import type { Origen } from '../pedido/origen';
import { MAXIMO } from './contrasena';
import { sinContarDatos } from './falla';
import { abrirSesion, type CookieDeSesion } from './herramienta';
import { type ConLimite, conLimite } from './limite';
import { anotarIntento } from './lineas';
import { huellaDelCorreo, nombreEntero, quienEs, usuarioDelCorreo } from './usuarios';

/** Lo que hace falta para hacer algo del ingreso. */
export type Contexto = {
  /** El identificador que pone la pantalla cada vez que se envía. */
  pedido: string;
  origen: Origen;
  base?: Base;
  entorno?: Entorno;
};

export type ErroresDe<Campo extends string> = {
  estado: 'revisar';
  errores: Partial<Record<Campo, string>>;
};

/** Ingresa con correo y contraseña. La cookie vale recién cuando esto termina bien. */
export async function ingresar(
  datos: { correo: string; contrasena: string; queda?: boolean },
  { pedido, origen, base = obtenerBase(), entorno = process.env }: Contexto,
): Promise<ConLimite<CookieDeSesion> | ErroresDe<'correo' | 'contrasena'>> {
  const correo = emprolijarCorreo(datos.correo);
  const { contrasena, queda } = datos;
  // Antes de calcular nada, y sin contarlo como un error: todavía no se probó ninguna contraseña.
  const errores = {
    ...(!esCorreo(correo) && {
      correo: correo ? 'Ese correo no está bien escrito.' : 'Escribí tu correo.',
    }),
    ...(!contrasena && { contrasena: 'Escribí tu contraseña.' }),
    ...(contrasena.length > MAXIMO && { contrasena: `Puede tener hasta ${MAXIMO} caracteres.` }),
  };
  if (Object.keys(errores).length > 0) return { estado: 'revisar', errores };

  return sinContarDatos(async () => {
    const usuario = await usuarioDelCorreo(base, correo);
    return conLimite<CookieDeSesion>(
      { pedido, sobre: usuario?.id ?? huellaDelCorreo(correo, entorno), ip: origen.ip },
      {
        async comprobar(operacion) {
          const cookie = await abrirSesion(
            operacion,
            { correo, contrasena },
            { entorno, origen, queda },
          );
          if (!cookie || !usuario) return { buena: false };
          await anotar(
            { quien: quienEs(usuario), origen, pedido },
            { accion: 'ingresar' },
            operacion,
          );
          return { buena: true, resultado: cookie };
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
  });
}
