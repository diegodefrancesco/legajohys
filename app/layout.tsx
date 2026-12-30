import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'LegajoHYS' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  );
}
