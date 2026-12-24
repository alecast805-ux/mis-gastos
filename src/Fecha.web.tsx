import React from 'react';
import type { FechaP } from './Fecha';

/** Solo para probar la app en el navegador. */
export const Fecha = ({ valor, min, max, onCambio }: FechaP) => (
  <input type="date" aria-label="Fecha" value={valor} min={min} max={max} onChange={(e) => e.target.value && onCambio(e.target.value)} style={{ font: '18px system-ui', minHeight: 44, background: 'none', border: 0, colorScheme: 'light' }} />
);
