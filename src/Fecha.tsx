import DateTimePicker from '@react-native-community/datetimepicker';
import React from 'react';
import { aFecha, iso } from './cuentas';
import { C } from './ui';

export type FechaP = { valor: string; min: string; max: string; onCambio: (f: string) => void };

/** Selector de fecha nativo del iPhone. */
export const Fecha = ({ valor, min, max, onCambio }: FechaP) => (
  <DateTimePicker
    mode="date"
    display="inline"
    locale="es-ES"
    themeVariant="light"
    accentColor={C.tintaRosa}
    value={aFecha(valor)}
    minimumDate={aFecha(min)}
    maximumDate={aFecha(max)}
    onChange={(_, d) => d && onCambio(iso(d))}
  />
);
