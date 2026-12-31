'use client';

import { useSyncExternalStore } from 'react';
import { Tabla } from '@/componentes/piezas/tabla';

/** Cada medida, con su nombre y para qué es. Los valores se leen de la lista de verdad. */
const MEDIDAS: Record<string, string> = {
  'Espacio 1': 'Lo mínimo: entre los renglones de la barra',
  'Espacio 2': 'Entre el nombre de un campo y su caja',
  'Espacio 3': 'Entre un botón y otro, y entre un ícono y su texto',
  'Espacio 4': 'Entre lo que va adentro de una tarjeta',
  'Espacio 5': 'Entre una tarjeta y otra, y su borde de adentro',
  'Espacio 6': 'El borde de adentro de una ventana',
  'Espacio 7': 'Arriba y abajo de una pantalla vacía',
  'Letra mínima': 'Los contadores',
  'Letra chica': 'El texto secundario, los estados y el pie',
  'Letra común': 'El texto',
  'Letra mediana': 'Lo que se escribe en un campo, y los títulos chicos',
  'Letra grande': 'Los títulos',
  'Letra enorme': 'El título de la pantalla',
  Renglón: 'El alto de un renglón de texto: cuántas veces su letra',
  'Renglón junto': 'Lo mismo, en los títulos y los botones',
  'Ícono chico': 'Los de los estados y los errores',
  'Ícono común': 'Todos los demás',
  'Ícono grande': 'Los de una pantalla vacía o que falla',
  Redondeado: 'Todas las esquinas',
  'Alto toque': 'Lo mínimo que mide lo que se toca',
  'Alto encabezado': 'El encabezado',
  'Alto franja': 'La franja «Sin conexión»',
  'Ancho barra': 'La barra lateral',
  'Ancho barra contraída': 'La barra lateral, contraída',
  'Ancho contenido': 'Lo máximo que se estira una pantalla',
  'Ancho angosto': 'Lo máximo, en las pantallas sin encabezado',
  'Ancho ventana': 'Lo máximo, en una ventana o un aviso',
  Margen: 'Lo que queda libre alrededor del contenido',
};

export function Medidas() {
  return (
    <Tabla nombre="Lista de medidas" columnas={['Medida', 'Valor', 'Dónde se ve']}>
      {Object.entries(MEDIDAS).map(([medida, uso]) => (
        <Medida key={medida} medida={medida} uso={uso} />
      ))}
    </Tabla>
  );
}

function Medida({ medida, uso }: { medida: string; uso: string }) {
  const valor = useSyncExternalStore(
    alCambiarElTamano,
    () => getComputedStyle(document.documentElement).getPropertyValue(enLaLista(medida)).trim(),
    () => '',
  );
  return (
    <tr>
      <td>{medida}</td>
      <td>{enPixeles(valor)}</td>
      <td>
        {medida.startsWith('Espacio') && valor && (
          <>
            <svg width={valor} height="0.75rem" aria-hidden="true">
              <rect width="100%" height="100%" fill="currentColor" />
            </svg>{' '}
          </>
        )}
        {uso}
      </td>
    </tr>
  );
}

/** «Ícono común» es `--icono-comun`. */
function enLaLista(medida: string): string {
  const sinTildes = medida.normalize('NFD').replace(/\p{Mn}/gu, '');
  return `--${sinTildes.toLowerCase().replaceAll(' ', '-')}`;
}

/** Algunas medidas son otras en el celular. */
function alCambiarElTamano(avisar: () => void): () => void {
  window.addEventListener('resize', avisar);
  return () => window.removeEventListener('resize', avisar);
}

function enPixeles(valor: string): string {
  const numero = Number.parseFloat(valor);
  if (valor.endsWith('rem')) return `${numero * 16} píxeles`;
  return valor.endsWith('px') ? `${numero} píxeles` : valor.replace('.', ',');
}
