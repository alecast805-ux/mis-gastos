import { createContext, useContext } from 'react';
import type { Estado } from './cuentas';

export type QueHoja =
  | { tipo: 'apuntar' }
  | { tipo: 'mov'; id: string; mes: string }
  | { tipo: 'fijo'; id: string | null }
  | { tipo: 'ahorro'; mes: string }
  | { tipo: 'privacidad' };

export type Contexto = {
  e: Estado;
  hoy: string;
  mes: string;
  ponMes: (m: string) => void;
  filtro: string | null;
  ponFiltro: (c: string | null) => void;
  cambia: (f: (e: Estado) => Estado) => Promise<boolean>;
  abre: (h: QueHoja) => void;
  cierra: () => void;
  avisa: (texto: string, deshacer?: () => void) => void;
  empiezaDeCero: () => void;
};
export const Ctx = createContext<Contexto>(null as unknown as Contexto);
export const useCuentas = () => useContext(Ctx);
