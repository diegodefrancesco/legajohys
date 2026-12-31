import type { MetadataRoute } from 'next';
import { coloresDe } from '@/lib/aspecto/paletas';

/** El nombre y los íconos para la pantalla de inicio. Se abre en el navegador de siempre. */
export default function manifest(): MetadataRoute.Manifest {
  const colores = coloresDe('verde', 'claro');
  return {
    name: 'LegajoHYS',
    short_name: 'LegajoHYS',
    lang: 'es-AR',
    start_url: '/',
    display: 'browser',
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
