import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Encabezado } from '@/componentes/marco/encabezado';
import { Secciones } from '@/componentes/marco/secciones';

const consultora = { nombre: 'Consultora Ejemplo' };
const ICONOS = ['Buscar', 'Agenda general', 'Avisos', 'Tu usuario'];

function nombres(html: string): string[] {
  return [...html.matchAll(/<(?:button|a)[^>]*aria-label="([^"]*)"/g)].map(([, uno = '']) => uno);
}

describe('lo que todavía no está conectado', () => {
  it('sin íconos, el encabezado lleva solo la consultora', () => {
    const html = renderToStaticMarkup(<Encabezado consultora={consultora} />);
    expect(nombres(html)).toEqual(['Consultora Ejemplo, ir al inicio']);
  });

  it('un ícono aparece solo cuando recibe a dónde va, y siempre en su orden', () => {
    const todos = {
      usuario: {},
      avisos: { contador: 100 },
      buscar: {},
      agenda: { href: '/agenda' },
    };
    const html = renderToStaticMarkup(<Encabezado consultora={consultora} iconos={todos} />);
    expect(nombres(html).slice(1)).toEqual([ICONOS[0], ICONOS[1], 'Avisos: 99+', ICONOS[3]]);

    const uno = renderToStaticMarkup(
      <Encabezado consultora={consultora} iconos={{ agenda: {} }} />,
    );
    expect(nombres(uno).slice(1)).toEqual(['Agenda general']);
  });

  it('el engranaje aparece solo si está conectado', () => {
    const lugar = { empresa: 'Empresa Ejemplo SA', nombre: 'Planta Norte', cambiar: {} };
    const sin = renderToStaticMarkup(<Encabezado consultora={consultora} lugar={lugar} />);
    expect(sin).toContain('Planta Norte');
    expect(sin).not.toContain('Configuración del lugar');
    const con = renderToStaticMarkup(
      <Encabezado consultora={consultora} lugar={{ ...lugar, configurar: {} }} />,
    );
    expect(nombres(con)).toContain('Configuración del lugar');
  });

  it('una sección aparece solo cuando recibe a dónde va', () => {
    expect(renderToStaticMarkup(<Secciones />)).not.toContain('<li');
    const html = renderToStaticMarkup(<Secciones secciones={{ checklists: {}, agenda: {} }} />);
    const secciones = html.split('<li').slice(1);
    expect(secciones).toHaveLength(2);
    expect(secciones[0]).toContain('Agenda');
    expect(secciones[1]).toContain('Checklists');
  });
});
