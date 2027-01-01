import { writeFileSync } from 'node:fs';
import { estilosDeLosColores } from '../lib/aspecto/paletas';

/** Escribe el archivo de estilos con los colores de la lista. */
writeFileSync(new URL('../app/estilos/colores.css', import.meta.url), estilosDeLosColores());
console.log('Listo: app/estilos/colores.css');
