import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, onTestFinished } from 'vitest';
import { baseDescartable, existeLaTabla, SERVIDOR } from './preparar';

const RAIZ = fileURLToPath(new URL('../..', import.meta.url));
const CUENTA_DE_CAMBIOS = 'drizzle.__drizzle_migrations';

/**
 * Corre el mismo comando que corre el hosting, tal como está en package.json, pero con un
 * programa de mentira en lugar del que arma la aplicación: termina como se le pide.
 */
function publicar(entorno: Record<string, string>, { seArma = true } = {}) {
  const carpeta = mkdtempSync(join(tmpdir(), 'legajohys-'));
  onTestFinished(() => rmSync(carpeta, { recursive: true, force: true }));
  const salida = seArma ? 0 : 1;
  writeFileSync(join(carpeta, 'next.cmd'), `@echo armando\r\n@exit /b ${salida}\r\n`);
  writeFileSync(join(carpeta, 'next'), `#!/bin/sh\necho armando\nexit ${salida}\n`);
  chmodSync(join(carpeta, 'next'), 0o755);

  const { scripts } = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')) as {
    scripts: { build: string };
  };
  const heredado = Object.fromEntries(
    Object.entries(process.env).filter(
      ([nombre]) => !/^(path|DATABASE_URL|NETLIFY|CONTEXT|VERCEL_ENV)$/i.test(nombre),
    ),
  );
  const ruta = [carpeta, join(RAIZ, 'node_modules', '.bin'), process.env.PATH].join(delimiter);
  const resultado = spawnSync(scripts.build, {
    cwd: RAIZ,
    shell: true,
    encoding: 'utf8',
    env: { ...heredado, PATH: ruta, ...entorno } as unknown as NodeJS.ProcessEnv,
  });
  return { salida: resultado.status, texto: resultado.stdout + resultado.stderr };
}

describe('el comando que corre el hosting', () => {
  it('arma la aplicación y después prepara la base', async () => {
    const { direccion, cliente } = await baseDescartable();
    const { salida, texto } = publicar({ DATABASE_URL: direccion });
    expect(texto).toMatch(/armando[\s\S]*La base está al día|armando[\s\S]*La base quedó al día/);
    expect(salida).toBe(0);
    expect(await existeLaTabla(cliente, CUENTA_DE_CAMBIOS)).toBe(true);
  });

  it('si la aplicación no se arma, termina con error y no toca la base', async () => {
    const { direccion, cliente } = await baseDescartable();
    const { salida } = publicar({ DATABASE_URL: direccion }, { seArma: false });
    expect(salida).not.toBe(0);
    expect(await existeLaTabla(cliente, CUENTA_DE_CAMBIOS)).toBe(false);
  });

  it('en una copia de prueba no toca la base', async () => {
    const { direccion, cliente } = await baseDescartable();
    const entorno = { DATABASE_URL: direccion, NETLIFY: 'true', CONTEXT: 'deploy-preview' };
    expect(publicar(entorno).salida).toBe(0);
    expect(await existeLaTabla(cliente, CUENTA_DE_CAMBIOS)).toBe(false);
  });

  it('sin la dirección de la base, falla y dice qué variable falta', () => {
    const { salida, texto } = publicar({});
    expect(salida).not.toBe(0);
    expect(texto).toContain('Falta la variable DATABASE_URL');
  });

  it.each([
    ['mal escrita', 'servidor-secreto:clave-secreta'],
    ['con un servidor que no existe', 'postgresql://ana:clave-secreta@servidor-secreto.invalid/x'],
    ['con la clave equivocada', SERVIDOR.replace(/:[^:@/]+@/, ':clave-secreta@')],
  ])('con la dirección %s, nombra la variable y no muestra su valor', (_, direccion) => {
    const { salida, texto } = publicar({ DATABASE_URL: direccion });
    expect(salida).not.toBe(0);
    expect(texto).toContain('DATABASE_URL');
    expect(texto).not.toMatch(/secret[ao]/);
    expect(texto).not.toContain(direccion);
  });
});
