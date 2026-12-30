export type Entorno = Readonly<Record<string, string | undefined>>;

/**
 * Dice si esta instalación es de prueba. Habilita borrar todos los datos, así que ante la
 * duda es «no»: vale únicamente `si`, escrito tal cual.
 */
export function esInstalacionDePrueba(entorno: Entorno = process.env): boolean {
  return entorno.INSTALACION_DE_PRUEBA === 'si';
}
