// Cálculos de la app. Sin React ni almacenamiento, para poder probarlos solos.
// Todas las cantidades van en céntimos y las fechas en texto: 'AAAA-MM-DD' o 'AAAA-MM'.

export type Tipo = 'g' | 'i'; // gasto o ingreso
export type Movimiento = { t: Tipo; c: number; cat: string | null; nota: string; f: string; n: number };
export type Fijo = {
  t: Tipo;
  nombre: string;
  cat: string | null;
  dia: number;
  hist: { desde: string; c: number }[]; // cada cambio de importe, con el mes desde el que cuenta
  hasta: string | null; // último mes en que cuenta
};
export type Ajustes = { ahorro: number; desde: string };
export type Estado = {
  ajustes: Ajustes | null;
  fijos: Record<string, Fijo>;
  meses: Record<string, Record<string, Movimiento>>;
};
export type Apunte = Movimiento & { id: string; fijo: boolean };

export const VACIO: Estado = { ajustes: null, fijos: {}, meses: {} };

export const CATEGORIAS: Record<string, string> = {
  super: 'Supermercado',
  fuera: 'Comer fuera',
  transporte: 'Transporte',
  casa: 'Casa y facturas',
  ocio: 'Ocio',
  compras: 'Compras',
  salud: 'Salud',
  otros: 'Otros',
};
export const claveCat = (c: string | null) => (c && Object.hasOwn(CATEGORIAS, c) ? c : 'otros');
export const nombreCat = (c: string | null) => CATEGORIAS[claveCat(c)];

/* Fechas */
const p2 = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const hoyIso = () => iso(new Date());
export const aFecha = (f: string) => {
  const [y, m, d] = f.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
};
export const ayerDe = (f: string) => {
  const d = aFecha(f);
  d.setDate(d.getDate() - 1);
  return iso(d);
};
export const mesDe = (f: string) => f.slice(0, 7);
export const diaDe = (f: string) => Number(f.slice(8));
export const sumaMes = (m: string, n: number) => {
  const [y, k] = m.split('-').map(Number);
  return mesDe(iso(new Date(y, k - 1 + n, 1)));
};
export const diasDe = (m: string) => {
  const [y, k] = m.split('-').map(Number);
  return new Date(y, k, 0).getDate();
};
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const nombreMes = (m: string) => MESES[Number(m.slice(5, 7)) - 1];
export const mesLargo = (m: string) => `${nombreMes(m)} ${m.slice(0, 4)}`;
export const nombreDia = (f: string, hoy: string) => {
  const s = `${SEMANA[aFecha(f).getDay()]} ${diaDe(f)}`;
  if (f === hoy) return `Hoy, ${s}`;
  if (f === ayerDe(hoy)) return `Ayer, ${s}`;
  return s[0].toUpperCase() + s.slice(1);
};

/* Dinero */
export function euros(c: number, decimales = c % 100 !== 0) {
  const a = Math.abs(c);
  const entero = String(Math.floor(decimales ? a / 100 : Math.round(a / 100))).replace(/\B(?=(\d{3})+$)/g, '.');
  return `${c < 0 && a > 0 ? '−' : ''}${entero}${decimales ? ',' + p2(a % 100) : ''}\u00a0€`;
}
export const paraCampo = (c: number) => (c / 100).toFixed(c % 100 ? 2 : 0).replace('.', ',');
/** Entiende '1.500', '1.234,56', '12,5' o '12.5'. Devuelve céntimos, o null si no es una cantidad. */
export function lee(texto: string, admiteNegativo = false): number | null {
  let s = texto.replace(/[\s€]/g, '').replace('−', '-');
  let signo = 1;
  if (admiteNegativo && s[0] === '-') {
    signo = -1;
    s = s.slice(1);
  }
  if (!/^\d[\d.,]*$|^[.,]\d+$/.test(s)) return null;
  const punto = s.lastIndexOf('.');
  const coma = s.lastIndexOf(',');
  if (punto >= 0 && coma >= 0) s = coma > punto ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (coma >= 0) s = s.replace(',', '.');
  else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) && n < 1e9 ? signo * Math.round(n * 100) || 0 : null;
}

/* Cuentas */
export function importeEn(x: Fijo, m: string) {
  if (x.hasta && x.hasta < m) return null;
  let r: { desde: string; c: number } | null = null;
  for (const h of x.hist) if (h.desde <= m && (!r || h.desde > r.desde)) r = h;
  return r;
}
export function apuntesDe(e: Estado, m: string): Apunte[] {
  const r: Apunte[] = Object.entries(e.meses[m] ?? {}).map(([id, v]) => ({ ...v, id, fijo: false }));
  for (const [id, x] of Object.entries(e.fijos)) {
    const h = importeEn(x, m);
    if (h?.c) r.push({ id, fijo: true, t: x.t, c: h.c, cat: x.cat, nota: x.nombre, f: `${m}-${p2(Math.min(x.dia, diasDe(m)))}`, n: 0 });
  }
  return r;
}
export const suma = (l: Apunte[], t: Tipo) => l.reduce((a, x) => a + (x.t === t ? x.c : 0), 0);
/** Lo que se ha ahorrado (o perdido) desde el principio hasta el mes anterior a m. */
export function netoAntes(e: Estado, m: string) {
  let a = 0;
  if (e.ajustes)
    for (let k = e.ajustes.desde; k < m; k = sumaMes(k, 1)) {
      const l = apuntesDe(e, k);
      a += suma(l, 'i') - suma(l, 'g');
    }
  return a;
}
export function resumen(e: Estado, m: string, hoy: string) {
  const l = apuntesDe(e, m);
  const pend = l.filter((x) => x.f > hoy);
  const ingresos = suma(l, 'i');
  const gastos = suma(l, 'g');
  const ahorro = (e.ajustes?.ahorro ?? 0) + netoAntes(e, m);
  const porCobrar = suma(pend, 'i');
  const porPagar = suma(pend, 'g');
  const base = ingresos ? 0 : ahorro; // sin ingresos, se vive de lo ahorrado
  const finDeMes = ahorro + ingresos - gastos;
  return {
    apuntes: l, ingresos, gastos, ahorro, porCobrar, porPagar, base, finDeMes,
    queda: base + ingresos - gastos,
    total: finDeMes - porCobrar + porPagar,
    actual: m === mesDe(hoy),
  };
}
export type Resumen = ReturnType<typeof resumen>;
export type Punto = { d: number; q: number; g: number };
/** Lo que queda al final de cada día. Lo fijo se cuenta desde el día 0. */
export function serie(r: Resumen, m: string, hoy: string) {
  const dias = diasDe(m);
  const fin = r.actual ? diaDe(hoy) : dias;
  const fijos = r.apuntes.filter((x) => x.fijo);
  const sueltos = r.apuntes.filter((x) => !x.fijo);
  let q = r.base + suma(fijos, 'i') - suma(fijos, 'g');
  const puntos: Punto[] = [{ d: 0, q, g: 0 }];
  for (let d = 1; d <= fin; d++) {
    const k = sueltos.filter((x) => diaDe(x.f) === d);
    const g = suma(k, 'g');
    q += suma(k, 'i') - g;
    puntos.push({ d, q, g });
  }
  return { puntos, dias, inicio: puntos[0].q, conRitmo: r.ingresos > 0 && puntos[0].q > 0 };
}
export function porCategoria(l: Apunte[]) {
  const g: Record<string, number> = {};
  for (const x of l) if (x.t === 'g') g[claveCat(x.cat)] = (g[claveCat(x.cat)] ?? 0) + x.c;
  return Object.entries(g).sort((a, b) => b[1] - a[1]);
}
/** Gastos que se repiten con el mismo concepto, importe y categoría. */
export function repetidos(e: Estado) {
  const c = new Map<string, { n: number; x: Movimiento }>();
  for (const mes of Object.values(e.meses))
    for (const x of Object.values(mes)) {
      if (x.t !== 'g' || !x.nota) continue;
      const k = `${x.nota.toLowerCase()}|${x.c}|${x.cat}`;
      const v = c.get(k);
      if (v) v.n++;
      else c.set(k, { n: 1, x });
    }
  return [...c.values()].filter((v) => v.n > 1).sort((a, b) => b.n - a.n).slice(0, 4).map((v) => v.x);
}

/* Cambios: devuelven un estado nuevo */
export const nuevoId = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export function quitaMov(e: Estado, id: string, m: string): Estado {
  const { [id]: _, ...resto } = e.meses[m] ?? {};
  return { ...e, meses: { ...e.meses, [m]: resto } };
}
export function ponMov(e: Estado, id: string, x: Movimiento, antes?: string): Estado {
  const b = antes && antes !== mesDe(x.f) ? quitaMov(e, id, antes) : e;
  const m = mesDe(x.f);
  return { ...b, meses: { ...b.meses, [m]: { ...b.meses[m], [id]: x } } };
}
export function ponFijo(e: Estado, id: string, x: Fijo | null): Estado {
  const { [id]: _, ...resto } = e.fijos;
  return { ...e, fijos: x ? { ...resto, [id]: x } : resto };
}
/** Cambia el importe desde el mes m, sin tocar los anteriores. */
export function cambiaImporte(hist: Fijo['hist'], m: string, c: number): Fijo['hist'] {
  return [...hist.filter((h) => h.desde !== m), { desde: m, c }].sort((a, b) => (a.desde < b.desde ? -1 : 1));
}
/** Último mes en que cuenta un gasto que se deja de pagar hoy. */
export const ultimoMes = (x: Fijo, hoy: string) => {
  const m = mesDe(hoy);
  return Math.min(x.dia, diasDe(m)) <= diaDe(hoy) ? m : sumaMes(m, -1);
};
export const errorFecha = (f: string, e: Estado, hoy: string) =>
  f > hoy ? 'La fecha no puede ser futura.'
  : e.ajustes && mesDe(f) < e.ajustes.desde ? `Tus cuentas empiezan en ${mesLargo(e.ajustes.desde)}. Elige una fecha a partir de ahí.`
  : '';
