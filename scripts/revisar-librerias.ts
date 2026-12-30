import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { revisarLibrerias } from '../lib/librerias';

/** Busca fallas conocidas en las librerías, y termina con error si alguna es grave. */
const EXCEPCIONES = new URL('../seguridad/excepciones-librerias.json', import.meta.url);

const consulta = spawnSync('pnpm audit --json', { shell: true, encoding: 'utf8' });
const { frenan, avisos } = revisarLibrerias({
  respuesta: consulta.stdout,
  excepciones: JSON.parse(readFileSync(EXCEPCIONES, 'utf8')),
  hoy: new Date().toISOString().slice(0, 10),
});

for (const aviso of avisos) console.log(`Aviso — ${aviso}`);
for (const motivo of frenan) console.error(`FRENA — ${motivo}`);
console.log(
  frenan.length > 0
    ? '\nHay algo que corregir antes de seguir.'
    : '\nNinguna librería tiene una falla grave sin resolver.',
);
process.exitCode = frenan.length > 0 ? 1 : 0;
