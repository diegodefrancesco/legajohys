import { randomBytes } from 'node:crypto';
import { and, count, eq, gt } from 'drizzle-orm';
import { anotar } from '../actividad/anotar';
import { correoDeContrasena } from '../correo/contrasena';
import { emprolijarCorreo } from '../correo/direccion';
import { type Correo, mandarCorreo } from '../correo/mandar';
import { type Base, obtenerBase } from '../db/base';
import { enlaces, intentos, usuarios } from '../db/tablas';
import { esperarTurno } from '../db/turno';
import type { Entorno } from '../instalacion-de-prueba';
import { direccionDelSitio } from '../variables';
import { revisarContrasena } from './contrasena';
import { sinContarDatos } from './falla';
import { herramienta } from './herramienta';
import type { Contexto, ErroresDe } from './ingresar';
import { destrabar } from './limite';
import { nombreDeLaConsultora, quienEs, type Usuario, usuarioDelCorreo } from './usuarios';

const HORA = 60 * 60_000;
/** Los enlaces que se le mandan a un usuario en una hora, para que nadie le llene la casilla. */
const POR_HORA = 3;

type ConBase = { base?: Base; entorno?: Entorno };

/** El nombre con el que la herramienta guarda cada enlace. En la base queda su huella. */
const guardadoComo = (clave: string) => `reset-password:${clave}`;

/**
 * Le manda a un usuario el enlace para cambiar su contraseña. Si el correo no es de nadie, o ya
 * se mandaron los de esta hora, no hace nada, y quien llama no se entera: la pantalla contesta
 * siempre lo mismo.
 */
export async function pedirEnlace(
  correo: string,
  { pedido, base = obtenerBase(), entorno = process.env }: ConBase & { pedido: string },
): Promise<void> {
  await sinContarDatos(async () => {
    const usuario = await usuarioDelCorreo(base, emprolijarCorreo(correo));
    if (!usuario) return;
    const armado = await base.transaction((operacion) =>
      armarEnlace(operacion, { usuario, pedido, entorno }),
    );
    if (armado) await mandarCorreo(armado, { base, entorno });
  });
}

async function armarEnlace(
  base: Base,
  { usuario, pedido, entorno }: { usuario: Usuario; pedido: string; entorno: Entorno },
): Promise<Correo | undefined> {
  await esperarTurno(base, `enlaces ${usuario.id}`);
  const ahora = new Date();
  const [mandados] = await base
    .select({ cuantos: count() })
    .from(intentos)
    .where(
      and(
        eq(intentos.sobre, usuario.id),
        eq(intentos.estado, 'enlace'),
        gt(intentos.cuando, new Date(ahora.getTime() - HORA)),
      ),
    );
  if (mandados!.cuantos >= POR_HORA) return undefined;
  const contado = await base
    .insert(intentos)
    .values({ pedido, sobre: usuario.id, cuando: ahora, estado: 'enlace' })
    .onConflictDoNothing()
    .returning();
  // El mismo pedido, que llegó otra vez: ya se mandó.
  if (contado.length === 0) return undefined;

  // Sirve solo el último.
  await base.delete(enlaces).where(eq(enlaces.usuarioId, usuario.id));
  const clave = randomBytes(32).toString('base64url');
  const { internalAdapter } = await herramienta(base, { entorno }).$context;
  await internalAdapter.createVerificationValue({
    identifier: guardadoComo(clave),
    value: usuario.id,
    expiresAt: new Date(ahora.getTime() + HORA),
  });
  const sitio = direccionDelSitio(entorno);
  return correoDeContrasena({
    para: usuario.correo,
    nombre: usuario.nombre,
    consultora: (await nombreDeLaConsultora(base)) ?? 'tu consultora',
    sitio,
    enlace: `${sitio}/contrasena-nueva?${new URLSearchParams({ clave })}`,
  });
}

/** De quién es un enlace. Si ya se usó, venció o se mandó otro, de nadie. */
async function usuarioDelEnlace(
  base: Base,
  clave: string,
  entorno: Entorno,
): Promise<Usuario | undefined> {
  if (!/^[\w-]{43}$/.test(clave)) return undefined;
  const { internalAdapter } = await herramienta(base, { entorno }).$context;
  const enlace = await internalAdapter.findVerificationValue(guardadoComo(clave));
  if (!enlace || enlace.expiresAt.getTime() <= Date.now()) return undefined;
  const [usuario] = await base.select().from(usuarios).where(eq(usuarios.id, enlace.value));
  return usuario;
}

/** Si un enlace todavía sirve. Mirarlo no lo gasta. */
export async function sirveElEnlace(
  clave: string,
  { base = obtenerBase(), entorno = process.env }: ConBase = {},
): Promise<boolean> {
  return sinContarDatos(async () => !!(await usuarioDelEnlace(base, clave, entorno)));
}

/**
 * Cambia la contraseña con el enlace. Cierra todas las sesiones de ese usuario, por si alguien
 * había entrado con la anterior, y lo destraba. No lo deja adentro: ingresa con la nueva.
 */
export async function cambiarConEnlace(
  { clave, contrasena }: { clave: string; contrasena: string },
  { pedido, origen, base = obtenerBase(), entorno = process.env }: Contexto,
): Promise<{ estado: 'bien' } | { estado: 'no-sirve' } | ErroresDe<'contrasena'>> {
  return sinContarDatos(() =>
    base.transaction(async (operacion) => {
      const usuario = await usuarioDelEnlace(operacion, clave, entorno);
      if (!usuario) return { estado: 'no-sirve' };
      const consultora = await nombreDeLaConsultora(operacion);
      const problema = revisarContrasena(contrasena, { ...usuario, consultora });
      if (problema) return { estado: 'revisar', errores: { contrasena: problema } };

      // Gasta el enlace: si se usa dos veces a la vez, la segunda no encuentra nada.
      const gastado = await herramienta(operacion, { entorno })
        .api.resetPassword({ body: { newPassword: contrasena, token: clave } })
        .catch((error: unknown) => {
          if (error instanceof Error && 'status' in error && error.status === 'BAD_REQUEST') {
            return undefined;
          }
          throw error;
        });
      if (!gastado) return { estado: 'no-sirve' };
      await destrabar(operacion, usuario.id);
      await anotar(
        { quien: quienEs(usuario), origen, pedido },
        { accion: 'cambiar-contrasena-por-correo' },
        operacion,
      );
      return { estado: 'bien' };
    }),
  );
}
