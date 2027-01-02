import { describe, expect, it } from 'vitest';
import { DIRECCION_DE_LA_COMPUTADORA, entornoDeLaComputadora } from '@/lib/computadora';
import { anotarLaIp } from '@/lib/pedido/ip';
import { origenDelPedido } from '@/lib/pedido/origen';
import { variablesQueFaltan } from '@/lib/variables';

describe('las variables para trabajar en la computadora', () => {
  it('no falta ninguna, y se sabe desde qué conexión se entra', () => {
    const entorno = entornoDeLaComputadora({});
    expect(variablesQueFaltan(entorno)).toEqual([]);
    const headers = new Headers({ 'x-forwarded-for': '::1' });
    anotarLaIp(headers, entorno);
    expect(origenDelPedido(headers, entorno).ip).toBe('::1');
  });

  it('se pueden cambiar o vaciar, menos la base', () => {
    const otras = { ENCABEZADO_IP: '', DATABASE_URL: 'postgresql://otra' };
    expect(entornoDeLaComputadora(otras)).toMatchObject({
      ENCABEZADO_IP: '',
      DATABASE_URL: DIRECCION_DE_LA_COMPUTADORA,
    });
  });
});
