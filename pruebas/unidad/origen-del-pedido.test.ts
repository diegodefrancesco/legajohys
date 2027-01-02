import { describe, expect, it } from 'vitest';
import { anotarLaIp, IP_DEL_VISITANTE } from '@/lib/pedido/ip';
import { origenDelPedido } from '@/lib/pedido/origen';

const ENTORNO = { ENCABEZADO_IP: 'x-ip-del-hosting' };
/** Lo que manda el navegador pasa primero por la entrada, y después lo lee la aplicación. */
const alEntrar = (
  mandado: Record<string, string>,
  entorno: Record<string, string | undefined> = ENTORNO,
) => {
  const headers = new Headers(mandado);
  anotarLaIp(headers, entorno);
  return origenDelPedido(headers).ip;
};
const ipDe = (valor: string, entorno?: Record<string, string | undefined>) =>
  alEntrar({ 'x-ip-del-hosting': valor, 'x-forwarded-for': '192.0.2.9' }, entorno);

describe('la IP', () => {
  it('sale solo del encabezado que nombra la variable', () => {
    expect(ipDe('203.0.113.10')).toBe('203.0.113.10');
    expect(ipDe('2001:db8::7')).toBe('2001:db8::7');
    expect(alEntrar({ 'x-forwarded-for': '192.0.2.9' })).toBeNull();
  });

  it('no vale la que mande quien entra', () => {
    const inventada = { [IP_DEL_VISITANTE]: '192.0.2.9' };
    expect(alEntrar({ ...inventada, 'x-ip-del-hosting': '203.0.113.10' })).toBe('203.0.113.10');
    expect(alEntrar(inventada)).toBeNull();
    expect(alEntrar(inventada, {})).toBeNull();
  });

  it('es la de la entrada, aunque un paso del hosting cambie después su encabezado', () => {
    const headers = new Headers({ 'x-ip-del-hosting': '203.0.113.10' });
    anotarLaIp(headers, ENTORNO);
    headers.set('x-ip-del-hosting', '192.0.2.9');
    expect(origenDelPedido(headers).ip).toBe('203.0.113.10');
  });

  it('sin la variable, o con una que no sirve, queda vacía', () => {
    for (const mala of [undefined, '', ' ', 'con espacios', 'raro:', 'ñandú']) {
      expect(ipDe('203.0.113.10', { ENCABEZADO_IP: mala }), mala).toBeNull();
    }
  });

  it('con varias, o mal escrita, queda vacía', () => {
    for (const mala of ['', '203.0.113.10, 192.0.2.1', '203.0.113', 'hola', 'fe80::1%eth0']) {
      expect(ipDe(mala), mala).toBeNull();
    }
  });
});

const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; K) AppleWebKit/537.36 (KHTML, like Gecko)';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15';

describe('el navegador y el sistema', () => {
  const aparatoDe = (texto: string) => {
    const { navegador, sistema } = origenDelPedido(new Headers({ 'user-agent': texto }));
    return [navegador, sistema];
  };

  it.each([
    [`${PC} Chrome/143.0.0.0 Safari/537.36`, 'Chrome', 'Windows'],
    [`${PC} Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0`, 'Edge', 'Windows'],
    [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:145.0) Gecko/20100101 Firefox/145.0',
      'Firefox',
      'Windows',
    ],
    [`${MAC} (KHTML, like Gecko) Version/18.5 Safari/605.1.15`, 'Safari', 'Mac'],
    [`${IPHONE} (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1`, 'Safari', 'iPhone'],
    [`${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36`, 'Chrome', 'Android'],
    [
      `${ANDROID} SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36`,
      'Samsung Internet',
      'Android',
    ],
  ])('reconoce %s', (texto, navegador, sistema) => {
    expect(aparatoDe(texto)).toEqual([navegador, sistema]);
  });

  it('un texto inventado dice «Navegador desconocido», y no se guarda', () => {
    for (const texto of ['<script>alert(1)</script>', 'DNI 11.111.111', 'constructor/1.0']) {
      expect(aparatoDe(texto)).toEqual(['Navegador desconocido', null]);
    }
  });

  it('si el aparato no dice nada, quedan vacíos', () => {
    expect(origenDelPedido(new Headers())).toEqual({
      ip: null,
      navegador: null,
      sistema: null,
    });
  });
});
