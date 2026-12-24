import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as q from '../src/cuentas.ts';

const HOY = '2026-12-24';
const mov = (t: q.Tipo, c: number, f: string, cat = 'super', nota = ''): q.Movimiento => ({ t, c, cat: t === 'g' ? cat : null, nota, f, n: 1 });
const base = (): q.Estado => ({
  ajustes: { ahorro: 300000, desde: '2026-10' },
  fijos: { sueldo: { t: 'i', nombre: 'Ingreso mensual', cat: null, dia: 1, hist: [{ desde: '2026-10', c: 150000 }], hasta: null } },
  meses: { '2026-10': { a: mov('g', 100000, '2026-10-12') } },
});
const e2 = (n: number) => q.euros(n).replace('\u00a0', ' ');

test('formatea en euros', () => {
  assert.deepEqual([0, 5, 123456, 100000000, -1250, 150000].map(e2), ['0 €', '0,05 €', '1.234,56 €', '1.000.000 €', '−12,50 €', '1.500 €']);
  assert.equal(q.euros(150000, true), '1.500,00\u00a0€');
});
test('entiende las cantidades como se escriben en España', () => {
  assert.deepEqual(['1.500', '1.234,56', '12.5', '12,5', '1,234.56', ',5', '€ 20', '0.500', 'abc', '', '1-2', '-5'].map((s) => q.lee(s)), [150000, 123456, 1250, 1250, 123456, 50, 2000, 50, null, null, null, null]);
  assert.equal(q.lee('-12,5', true), -1250);
  for (const c of [0, 5, 1250, 150000]) assert.equal(q.lee(q.paraCampo(c)), c);
});
test('lo que sobra cada mes pasa al ahorro', () => {
  const r = q.resumen(base(), '2026-12', HOY);
  assert.equal(r.ahorro, 300000 + 50000 + 150000);
  assert.equal(r.queda, 150000);
  assert.equal(r.total, 650000);
});
test('lo pendiente no cuenta en el dinero de hoy', () => {
  const e = q.ponFijo(base(), 'gym', { t: 'g', nombre: 'Gimnasio', cat: 'salud', dia: 28, hist: [{ desde: '2026-12', c: 3000 }], hasta: null });
  const r = q.resumen(e, '2026-12', HOY);
  assert.deepEqual([r.queda, r.porPagar, r.total, r.finDeMes], [147000, 3000, 650000, 647000]);
});
test('subir el sueldo no cambia los meses pasados', () => {
  const e = base();
  e.fijos.sueldo = { ...e.fijos.sueldo, hist: q.cambiaImporte(e.fijos.sueldo.hist, '2026-12', 200000) };
  assert.equal(q.resumen(e, '2026-11', HOY).ingresos, 150000);
  assert.equal(q.resumen(e, '2026-12', HOY).ingresos, 200000);
  assert.equal(q.resumen(e, '2026-12', HOY).ahorro, 500000);
});
test('un gasto fijo terminado deja de contar', () => {
  const x: q.Fijo = { t: 'g', nombre: 'Luz', cat: 'casa', dia: 28, hist: [{ desde: '2026-10', c: 5000 }], hasta: null };
  assert.equal(q.ultimoMes(x, HOY), '2026-11');
  assert.equal(q.ultimoMes({ ...x, dia: 5 }, HOY), '2026-12');
  assert.equal(q.importeEn({ ...x, hasta: '2026-11' }, '2026-12'), null);
  assert.equal(q.importeEn({ ...x, hasta: '2026-11' }, '2026-11')?.c, 5000);
});
test('el día 31 se ajusta a los meses cortos', () => {
  const e = base();
  e.fijos.sueldo.dia = 31;
  e.ajustes!.desde = '2026-02';
  e.fijos.sueldo.hist[0].desde = '2026-02';
  assert.equal(q.apuntesDe(e, '2026-02')[0].f, '2026-02-28');
});
test('la gráfica acaba en lo que queda', () => {
  let e = q.ponMov(base(), 'b', mov('g', 6240, '2026-12-02'));
  e = q.ponMov(e, 'c', mov('i', 5000, '2026-12-12'));
  const r = q.resumen(e, '2026-12', HOY);
  const z = q.serie(r, '2026-12', HOY);
  assert.equal(z.puntos.at(-1)!.q, r.queda);
  assert.equal(z.puntos.length, 25);
});
test('sin ingresos se vive del ahorro', () => {
  const e: q.Estado = { ajustes: { ahorro: 100000, desde: '2026-12' }, fijos: {}, meses: {} };
  assert.equal(q.resumen(q.ponMov(e, 'a', mov('g', 2500, HOY)), '2026-12', HOY).queda, 97500);
});
test('cambiar la fecha mueve el movimiento de mes sin duplicarlo', () => {
  const e = q.ponMov(base(), 'a', mov('g', 100000, '2026-11-03'), '2026-10');
  assert.deepEqual([Object.keys(e.meses['2026-10']), Object.keys(e.meses['2026-11'])], [[], ['a']]);
});
test('sumar meses cruza el año', () => assert.deepEqual([q.sumaMes('2026-12', 1), q.sumaMes('2026-01', -1)], ['2027-01', '2025-12']));
test('avisa de fechas imposibles', () => {
  assert.match(q.errorFecha('2026-12-25', base(), HOY), /futura/);
  assert.match(q.errorFecha('2026-09-30', base(), HOY), /octubre 2026/);
  assert.equal(q.errorFecha(HOY, base(), HOY), '');
});
