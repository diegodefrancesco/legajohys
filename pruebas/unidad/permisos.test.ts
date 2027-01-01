import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { SIN_USUARIO } from '@/lib/ingreso/sin-usuario';

const RAIZ = join(import.meta.dirname, '../..');
/** Los archivos que Next.js abre como una dirección, además de los que llevan acciones. */
const DIRECCION =
  /(^|\/)(page|route|default|manifest|sitemap|robots|icon|apple-icon|opengraph-image)\.tsx?$/;

function archivos(carpeta: string): string[] {
  return readdirSync(join(RAIZ, carpeta), { recursive: true, encoding: 'utf8' })
    .filter((archivo) => /\.tsx?$/.test(archivo))
    .map((archivo) => `${carpeta}/${archivo.split(sep).join('/')}`);
}

const arbol = (codigo: string) =>
  ts.createSourceFile('uno.tsx', codigo, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

const esDeAcciones = (codigo: string) => {
  const [primera] = arbol(codigo).statements;
  return (
    !!primera && ts.isExpressionStatement(primera) && /^['"]use server/.test(primera.getText())
  );
};

/**
 * Lo que se puede llamar desde afuera y no empieza por comprobar quién es. Empezar es la primera
 * instrucción, después de `await connection()`, que no hace nada más que esperar la visita.
 */
function sinComprobar(codigo: string): string[] {
  const fuente = arbol(codigo);
  const sueltas: string[] = [];
  for (const declaracion of fuente.statements) {
    const exporta =
      ts.canHaveModifiers(declaracion) &&
      ts.getModifiers(declaracion)?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword);
    if (ts.isExportDeclaration(declaracion) || ts.isExportAssignment(declaracion)) {
      sueltas.push(declaracion.getText());
    }
    if (!exporta) continue;
    if (ts.isFunctionDeclaration(declaracion)) {
      const [primera, segunda] = declaracion.body!.statements;
      const empieza = primera?.getText() === 'await connection();' ? segunda : primera;
      if (!/await pedir(Usuario|Propietario)\(\)/.test(empieza?.getText() ?? '')) {
        sueltas.push(declaracion.name?.text ?? 'la principal');
      }
    } else if (ts.isVariableStatement(declaracion)) {
      // Una función guardada en una constante se escaparía de lo de arriba.
      if (/=>|function/.test(declaracion.getText())) sueltas.push(declaracion.getText());
    }
  }
  return sueltas;
}

const leer = (archivo: string) => readFileSync(join(RAIZ, archivo), 'utf8');
const todos = ['app', 'lib', 'componentes'].flatMap(archivos);
const abiertos = todos.filter(
  (archivo) =>
    (archivo.startsWith('app/') && DIRECCION.test(archivo)) || esDeAcciones(leer(archivo)),
);

describe('quién puede abrir cada cosa', () => {
  it('encuentra las pantallas y las acciones que hay', () => {
    expect(abiertos).toEqual(
      expect.arrayContaining([
        'app/page.tsx',
        'app/registro-de-actividad/page.tsx',
        'app/(sin-usuario)/ingresar/page.tsx',
        'app/(sin-usuario)/ingresar/acciones.ts',
        'lib/ingreso/salir.ts',
      ]),
    );
  });

  it('todo empieza por comprobarlo, salvo lo que está en la lista', () => {
    const fallas = abiertos
      .filter((archivo) => !Object.hasOwn(SIN_USUARIO, archivo))
      .flatMap((archivo) => sinComprobar(leer(archivo)).map((cual) => `${archivo}: ${cual}`));
    expect(fallas).toEqual([]);
  });

  it('en la lista no sobra nada, y cada una dice por qué', () => {
    for (const [archivo, motivo] of Object.entries(SIN_USUARIO)) {
      expect(existsSync(join(RAIZ, archivo)), archivo).toBe(true);
      expect(sinComprobar(leer(archivo)).length, archivo).toBeGreaterThan(0);
      expect(motivo.length, archivo).toBeGreaterThan(10);
    }
  });

  it('las acciones van en su propio archivo, donde esta prueba las ve', () => {
    for (const archivo of todos) {
      const veces = leer(archivo).match(/^\s*['"]use server['"];?\s*$/gm)?.length ?? 0;
      expect(veces, archivo).toBe(esDeAcciones(leer(archivo)) ? 1 : 0);
    }
  });

  it('el registro de actividad es solo para un propietario', () => {
    expect(leer('app/registro-de-actividad/page.tsx')).toContain('await pedirPropietario()');
  });

  it.each([
    ['export default async function P() { return <p>hola</p>; }', 1],
    ['export default async function P() { const a = await leer(); await pedirUsuario(); }', 1],
    ['export default async function P() { await connection(); await pedirUsuario(); }', 0],
    ['export async function borrar() { const yo = await pedirPropietario(); }', 0],
    ['export async function borrar() { pedirPropietario(); }', 1],
    ['export const borrar = async () => { await pedirUsuario(); };', 1],
    ['async function borrar() {} export { borrar };', 1],
    ["export * from './otra';", 1],
    ['async function ayuda() {} export type A = string;', 0],
  ])('esta prueba mira bien: %s', (codigo, cuantas) => {
    expect(sinComprobar(codigo)).toHaveLength(cuantas);
  });
});
