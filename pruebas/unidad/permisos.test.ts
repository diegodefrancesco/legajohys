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

/** Si lo primero que hace es esperar a `pedirUsuario()` o a `pedirPropietario()`. */
function empiezaPidiendo(que: ts.Node | undefined): boolean {
  if (!que) return false;
  if (ts.isExpressionStatement(que)) return empiezaPidiendo(que.expression);
  if (ts.isVariableStatement(que)) {
    return empiezaPidiendo(que.declarationList.declarations[0]?.initializer);
  }
  if (!ts.isAwaitExpression(que)) return false;
  const { expression: llamada } = que;
  if (!ts.isCallExpression(llamada) || !ts.isIdentifier(llamada.expression)) return false;
  if (/^pedir(Usuario|Propietario)$/.test(llamada.expression.text)) return true;
  // En `await armar(await pedirUsuario())`, lo de adentro va antes.
  return empiezaPidiendo(llamada.arguments[0]);
}

/** Una opción de la pantalla, como su título. Lo demás puede ser una función con otro nombre. */
function esUnDato(valor: ts.Expression | undefined): boolean {
  if (!valor) return false;
  if (ts.isObjectLiteralExpression(valor)) {
    return valor.properties.every(
      (una) => ts.isPropertyAssignment(una) && esUnDato(una.initializer),
    );
  }
  return (
    ts.isStringLiteral(valor) ||
    ts.isNumericLiteral(valor) ||
    valor.kind === ts.SyntaxKind.TrueKeyword ||
    valor.kind === ts.SyntaxKind.FalseKeyword
  );
}

/**
 * Lo que se puede llamar desde afuera y no empieza por comprobar quién es. Empezar es la primera
 * instrucción, sin condiciones, después de `await connection()`, que solo espera la visita. Todo
 * lo que se exporta de otra forma cuenta como que no lo comprueba.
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
    if (ts.isInterfaceDeclaration(declaracion) || ts.isTypeAliasDeclaration(declaracion)) continue;
    if (ts.isFunctionDeclaration(declaracion)) {
      const [primera, segunda] = declaracion.body!.statements;
      const empieza = primera?.getText() === 'await connection();' ? segunda : primera;
      if (!empiezaPidiendo(empieza)) sueltas.push(declaracion.name?.text ?? 'la principal');
    } else if (
      !ts.isVariableStatement(declaracion) ||
      !declaracion.declarationList.declarations.every(({ initializer }) => esUnDato(initializer))
    ) {
      sueltas.push(declaracion.getText());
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

  it('lo que se manda sin usuario pasa por donde se mira que no falte ninguna variable', () => {
    const acciones = Object.keys(SIN_USUARIO).filter((archivo) => esDeAcciones(leer(archivo)));
    expect(acciones.length).toBeGreaterThan(0);
    for (const archivo of acciones) {
      const funciones = arbol(leer(archivo)).statements.filter(ts.isFunctionDeclaration);
      for (const una of funciones) {
        expect(una.body!.statements.at(-1)!.getText(), archivo).toMatch(/^return responder\(/);
      }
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
    ['async function manejar() {} export const GET = manejar;', 1],
    ['export const { GET, POST } = manejadores;', 1],
    ['export const GET = conAlgo(manejar);', 1],
    ['export default class P {}', 1],
    ["export const metadata = { title: 'Uno' }; export const dynamic = 'force-dynamic';", 0],
    ['export async function borrar() { if (false) await pedirUsuario(); }', 1],
    ['export async function borrar() { const yo = false && (await pedirUsuario()); }', 1],
    ['export async function borrar() { await hacer(async () => { await pedirUsuario(); }); }', 1],
    ['export async function borrar() { const a = await leer(), yo = await pedirUsuario(); }', 1],
    ['export async function P() { const marco = await armar(await pedirUsuario()); }', 0],
    ['export async function P() { const { usuario } = await pedirUsuario(); }', 0],
  ])('esta prueba mira bien: %s', (codigo, cuantas) => {
    expect(sinComprobar(codigo)).toHaveLength(cuantas);
  });
});
