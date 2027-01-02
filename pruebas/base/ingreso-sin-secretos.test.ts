import { inspect } from 'node:util';
import { sql } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import { correosGuardados } from '@/lib/correo/mandar';
import { nuevoId } from '@/lib/id';
import { entrarConEmergencia } from '@/lib/ingreso/emergencia';
import { ingresar } from '@/lib/ingreso/ingresar';
import { cambiarConEnlace, pedirEnlace, sirveElEnlace } from '@/lib/ingreso/olvide';
import { crearLaInstalacion } from '@/lib/ingreso/primer-acceso';
import { leerSesion } from '@/lib/ingreso/sesiones';
import { CONTRASENA, conLaCookie, instalacionConUsuarios } from './preparar';

const EMERGENCIA = 'emergencia-secreta-de-las-pruebas';
const INVENTADO = 'inventado@secreto.com';
const MALA = 'contraseña secreta equivocada';
const NUEVA = 'contraseña secreta nueva';

describe('lo que queda escrito', () => {
  it('ninguna contraseña, clave, enlace ni correo, tampoco cuando falla', async () => {
    const dicho: unknown[] = [];
    for (const nivel of ['log', 'info', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(console, nivel).mockImplementation((...algo) => void dicho.push(...algo));
    }
    const { base, entorno: comun, envio: nuevo, lineas } = await instalacionConUsuarios();
    const entorno = { ...comun, CLAVE_DE_EMERGENCIA: EMERGENCIA };
    let red = 0;
    const envio = () => ({ ...nuevo(`198.51.100.${(red += 1)}`), entorno });
    const marta = { correo: 'marta@ejemplo.com' };
    let clave = '';
    let cookie = { nombre: '__Host-sesion', valor: '' };
    const primero = { nombre: 'Uno', apellido: 'Dos', consultora: 'Tres', correo: INVENTADO };

    const recorridos = [
      () => ingresar({ ...marta, contrasena: MALA }, envio()),
      () => ingresar({ correo: INVENTADO, contrasena: MALA }, envio()),
      async () => {
        const respuesta = await ingresar({ ...marta, contrasena: CONTRASENA }, envio());
        if (respuesta.estado === 'bien') cookie = respuesta.resultado;
      },
      () => leerSesion(conLaCookie(cookie), { base, entorno }),
      () => pedirEnlace(INVENTADO, { base, entorno, pedido: nuevoId() }),
      async () => {
        await pedirEnlace(marta.correo, { base, entorno, pedido: nuevoId() });
        clave = /clave=(\S+)/.exec((await correosGuardados(base))[0]!.texto)![1]!;
      },
      () => sirveElEnlace(clave, { base, entorno }),
      () => entrarConEmergencia({ ...marta, clave: MALA, contrasena: NUEVA }, envio()),
      () => entrarConEmergencia({ ...marta, clave: EMERGENCIA, contrasena: NUEVA }, envio()),
      () => cambiarConEnlace({ clave, contrasena: NUEVA }, envio()),
      () => crearLaInstalacion({ ...primero, clave: MALA, contrasena: NUEVA }, envio()),
    ];
    const probarTodos = async () => {
      for (const recorrido of recorridos) {
        try {
          await recorrido();
        } catch (error) {
          dicho.push(error);
        }
      }
    };

    await probarTodos();
    expect(dicho).toEqual([]);
    const registro = JSON.stringify(await lineas());
    const secretos = [CONTRASENA, MALA, NUEVA, EMERGENCIA, INVENTADO, 'marta@ejemplo.com', clave];
    for (const secreto of [...secretos, cookie.valor]) expect(registro).not.toContain(secreto);

    // Y otra vez, con cada tabla rota: la base cuenta en su error los datos que se querían guardar.
    for (const tabla of ['actividad', 'intentos', 'sesiones', 'enlaces', 'claves', 'usuarios']) {
      const antes = dicho.length;
      await base.execute(sql`alter table ${sql.identifier(tabla)} rename to otra`);
      await probarTodos();
      await base.execute(sql`alter table otra rename to ${sql.identifier(tabla)}`);
      expect(dicho.length, tabla).toBeGreaterThan(antes);
    }
    const errores = inspect(dicho, { depth: null, maxStringLength: null });
    expect(errores).toContain('Falló una operación del ingreso (código 42P01)');
    const token = cookie.valor.split('.')[0]!;
    for (const secreto of [...secretos, token]) expect(errores).not.toContain(secreto);
  });
});
