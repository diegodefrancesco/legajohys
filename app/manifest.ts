import type { MetadataRoute } from 'next';
import { coloresDe } from '@/lib/aspecto/paletas';

/**
 * El nombre, los íconos y cómo se abre desde la pantalla de inicio: en su propia ventana, sin la
 * barra del navegador. Necesita conexión igual que siempre, y no deja nada guardado.
 */
export default function manifest(): MetadataRoute.Manifest {
  const colores = coloresDe('verde', 'claro');
  return {
    id: '/',
    name: 'LegajoHYS',
    short_name: 'LegajoHYS',
    lang: 'es-AR',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: colores.fondo,
    theme_color: colores.encabezado,
    icons: [192, 512].flatMap((lado) =>
      (['any', 'maskable'] as const).map((purpose) => ({
        src: `/icono-${lado}.png`,
        sizes: `${lado}x${lado}`,
        type: 'image/png',
        purpose,
      })),
    ),
  };
}
