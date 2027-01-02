import { anotar } from '../actividad/anotar';
import { emprolijarCorreo, esCorreo } from '../correo/direccion';
import { type Base, obtenerBase } from '../db/base';
import { claves, configuracion, usuarios } from '../db/tablas';
import { esperarTurno } from '../db/turno';
import { nuevoId } from '../id';
import { leerVariable } from '../variables';
import { esLaDelHosting } from './clave-del-hosting';
import { revisarContrasena } from './contrasena';
import { sinContarDatos } from './falla';
import { abrirSesion, type CookieDeSesion, guardarClave } from './herramienta';
import type { Contexto, ErroresDe } from './ingresar';
import { type ConLimite, conLimite } from './limite';
import { anotarIntento } from './lineas';
import { hayUsuarios, quienEs, type Usuario } from './usuarios';

const LETRAS = 100;

export type DatosDelPrimero = {
  clave: string;
  nombre: string;
  apellido: string;
  correo: string;
  contrasena: string;
  consultora: string;
};
type Revisar = ErroresDe<keyof DatosDelPrimero>;
/** Ya hay un propietario: esta pantalla no existe más. */
type Cerrado = { estado: 'cerrado' };

/**
 * Crea el primer propietario y la consultora, y lo deja adentro. Pide la clave de la tarea diaria,
 * que tiene solo quien instaló: si no, cualquiera que encuentre la dirección se podría adelantar.
 */
export async function crearLaInstalacion(
  escritos: DatosDelPrimero,
  { pedido, origen, base = obtenerBase(), entorno = process.env }: Contexto,
): Promise<Exclude<ConLimite<never>, { estado: 'bien' }> | Adentro | Revisar | Cerrado> {
  return sinContarDatos(async () => {
    if (await hayUsuarios(base)) return { estado: 'cerrado' };
    if (!escritos.clave.trim()) {
      return { estado: 'revisar', errores: { clave: 'Escribí la clave.' } };
    }
    const respuesta = await conLimite<Adentro | Revisar | Cerrado>(
      { pedido, sobre: 'primer-acceso', ip: origen.ip },
      {
        async comprobar(operacion) {
          // Antes de decir nada de lo demás.
          if (!esLaDelHosting(escritos.clave, leerVariable('CRON_SECRET', entorno))) {
            return { buena: false };
          }
          const { errores, usuario, consultora } = revisar(escritos);
          if (Object.keys(errores).length > 0) {
            return { buena: true, resultado: { estado: 'revisar', errores } };
          }
          await esperarTurno(operacion, 'primer acceso');
          if (await hayUsuarios(operacion)) {
            return { buena: true, resultado: { estado: 'cerrado' } };
          }
          const { contrasena } = escritos;
          await operacion.insert(configuracion).values({ consultora });
          await crearUsuario(operacion, usuario, contrasena);
          const cookie = await abrirSesion(
            operacion,
            { correo: usuario.correo, contrasena },
            { entorno, origen },
          );
          if (!cookie) throw new Error('El primer propietario no pudo entrar.');
          await anotar(
            { quien: quienEs(usuario), origen, pedido },
            { accion: 'crear-instalacion' },
            operacion,
          );
          return { buena: true, resultado: { estado: 'bien', resultado: cookie } };
        },
        anotarElFallido: (operacion) => anotarIntento(operacion, { origen, pedido }),
      },
      base,
    );
    return respuesta.estado === 'bien' ? respuesta.resultado : respuesta;
  });
}
type Adentro = { estado: 'bien'; resultado: CookieDeSesion };

async function crearUsuario(base: Base, usuario: Usuario, contrasena: string): Promise<void> {
  const ahora = new Date();
  await base.insert(usuarios).values(usuario);
  await base.insert(claves).values({
    id: nuevoId(),
    usuarioId: usuario.id,
    cuenta: usuario.id,
    contrasena: await guardarClave(contrasena),
    creada: ahora,
    cambiada: ahora,
  });
}

function revisar(escritos: DatosDelPrimero) {
  const nombre = emprolijar(escritos.nombre);
  const apellido = emprolijar(escritos.apellido);
  const consultora = emprolijar(escritos.consultora);
  const correo = emprolijarCorreo(escritos.correo);
  const errores: Revisar['errores'] = {
    nombre: revisarTexto(nombre, 'Escribí tu nombre.'),
    apellido: revisarTexto(apellido, 'Escribí tu apellido.'),
    consultora: revisarTexto(consultora, 'Escribí el nombre de tu consultora.'),
    correo: esCorreo(correo)
      ? undefined
      : correo
        ? 'Ese correo no está bien escrito.'
        : 'Escribí tu correo.',
    contrasena: revisarContrasena(escritos.contrasena, { consultora, nombre, apellido, correo }),
  };
  const usuario: Usuario = { id: nuevoId(), nombre, apellido, correo, rol: 'propietario' };
  return {
    errores: Object.fromEntries(Object.entries(errores).filter(([, error]) => error)),
    usuario,
    consultora,
  };
}

/** En un solo renglón, y sin los caracteres que no se ven. */
function emprolijar(escrito: string): string {
  return escrito
    .slice(0, LETRAS * 10)
    .replace(/[\p{Cc}\s]+/gu, ' ')
    .trim();
}

function revisarTexto(texto: string, falta: string): string | undefined {
  if (!texto) return falta;
  return [...texto].length > LETRAS ? `Puede tener hasta ${LETRAS} letras.` : undefined;
}
