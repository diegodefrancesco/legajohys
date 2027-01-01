import { claves, configuracion, usuarios } from '@/lib/db/tablas';
import { guardarClave } from '@/lib/ingreso/herramienta';
import type { DatosFicticios } from '.';

/** Un identificador fijo, para que reponer los datos deje siempre lo mismo. */
export const id = (numero: number) => `01900000-0000-7000-8000-${String(numero).padStart(12, '0')}`;

const persona = (numero: number, nombre: string) => ({
  id: id(numero),
  nombre: `${nombre} Ejemplo`,
});
export const MARTA = persona(1, 'Marta');
export const ANA = persona(2, 'Ana');
export const PEDRO = persona(3, 'Pedro');
export const CARLA = persona(4, 'Carla');

const CUANDO = new Date('2025-11-03T18:00:00-03:00');

/** La consultora y quienes pueden entrar. Los cuatro tienen la misma contraseña. */
export const ingresoFicticio: DatosFicticios = {
  nombre: 'consultora y usuarios',
  async cargar(base, contrasena) {
    await base.insert(configuracion).values({ consultora: 'Consultora Ejemplo' });
    const guardada = await guardarClave(contrasena);
    for (const { id: usuarioId, nombre: entero } of [MARTA, ANA, PEDRO, CARLA]) {
      const nombre = entero.replace(' Ejemplo', '');
      await base.insert(usuarios).values({
        id: usuarioId,
        nombre,
        apellido: 'Ejemplo',
        correo: `${nombre.toLowerCase()}@ejemplo.com`,
        rol: usuarioId === MARTA.id || usuarioId === ANA.id ? 'propietario' : 'colaborador',
      });
      await base.insert(claves).values({
        id: usuarioId,
        usuarioId,
        cuenta: usuarioId,
        contrasena: guardada,
        creada: CUANDO,
        cambiada: CUANDO,
      });
    }
  },
};
