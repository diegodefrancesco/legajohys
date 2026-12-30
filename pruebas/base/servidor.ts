import { prenderLaBaseLocal } from '../../lib/computadora';

/** En la computadora prende la base local. En GitHub ya hay una, y llega en la variable. */
export default function prepararElServidor(): void {
  if (!process.env.SERVIDOR_DE_PRUEBAS) prenderLaBaseLocal();
}
