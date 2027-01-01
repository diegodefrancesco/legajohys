'use client';

import { catchError } from 'next/error';
import { ErrorAlCargar } from '@/componentes/estados/error';

/** Si no se puede leer el registro, lo dice en su lugar: el encabezado y el título quedan. */
export const SiFalla = catchError((_: object, { retry }) => <ErrorAlCargar alReintentar={retry} />);
