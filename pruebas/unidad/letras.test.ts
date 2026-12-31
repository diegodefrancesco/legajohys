import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const LIVIANAS = new URL('../../app/estilos/letras/', import.meta.url);
const ORIGINALES = new URL('../../fonts/', import.meta.url);

describe('las letras', () => {
  const archivos = readdirSync(LIVIANAS);

  it('están las cinco livianas, y pesan menos de 150 KB en total', () => {
    expect(archivos.sort()).toEqual([
      'inter-400.woff2',
      'inter-500.woff2',
      'inter-600.woff2',
      'outfit-600.woff2',
      'outfit-700.woff2',
    ]);
    const peso = archivos.reduce((suma, uno) => suma + statSync(new URL(uno, LIVIANAS)).size, 0);
    expect(peso).toBeLessThan(150_000);
  });

  it('todas están declaradas en los estilos', () => {
    const estilos = readFileSync(new URL('../letras.css', LIVIANAS), 'utf8');
    for (const archivo of archivos) expect(estilos).toContain(`./letras/${archivo}`);
  });

  it.each(['inter', 'outfit'])('la %s está con su licencia', (letra) => {
    const licencia = readFileSync(new URL(`${letra}/OFL.txt`, ORIGINALES), 'utf8');
    expect(licencia).toContain('SIL Open Font License, Version 1.1');
  });
});
