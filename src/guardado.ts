// Guarda las cuentas en el propio teléfono. Cada mes va en su clave, para escribir solo lo que cambia.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Estado } from './cuentas';

const P = 'cuentas/';

export async function carga(): Promise<Estado> {
  const claves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(P));
  const e: Estado = { ajustes: null, fijos: {}, meses: {} };
  for (const [k, v] of await AsyncStorage.multiGet(claves)) {
    if (!v) continue;
    const id = k.slice(P.length);
    const x = JSON.parse(v);
    if (id === 'ajustes') e.ajustes = x;
    else if (id === 'fijos') e.fijos = x;
    else e.meses[id] = x;
  }
  return e;
}

export async function guarda(antes: Estado, e: Estado) {
  const pon: [string, string][] = [];
  if (e.fijos !== antes.fijos) pon.push([P + 'fijos', JSON.stringify(e.fijos)]);
  for (const m in e.meses) if (e.meses[m] !== antes.meses[m]) pon.push([P + m, JSON.stringify(e.meses[m])]);
  if (e.ajustes && e.ajustes !== antes.ajustes) pon.push([P + 'ajustes', JSON.stringify(e.ajustes)]);
  if (pon.length) await AsyncStorage.multiSet(pon);
}

export async function borraTodo() {
  await AsyncStorage.multiRemove((await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(P)));
}
