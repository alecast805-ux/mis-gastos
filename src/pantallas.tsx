import React, { useState } from 'react';
import { Pressable, ScrollView, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useCuentas } from './contexto';
import {
  apuntesDe, claveCat, CATEGORIAS, diaDe, diasDe, euros, hoyIso, importeEn, lee, mesDe, mesLargo, nombreCat, nombreDia, nombreMes,
  porCategoria, resumen, suma, sumaMes, type Apunte, type Estado, type Resumen,
} from './cuentas';
import { Grafica } from './Grafica';
import { confirma } from './Hojas';
import { Boton, C, Campo, Dia, Enlace, Error, F, Importe, Linea, Texto, Titulo } from './ui';

/* Cabecera con el mes y sus flechas */
export function Meses() {
  const { e, mes, hoy, ponMes } = useCuentas();
  const flecha = (n: number, d: string, etiqueta: string, no: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} accessibilityState={{ disabled: no }} disabled={no} onPress={() => ponMes(sumaMes(mes, n))} style={({ pressed }) => [s.flecha, { opacity: no ? 0.3 : pressed ? 0.5 : 1 }]}>
      <Svg width={22} height={22} viewBox="0 0 20 20"><Path d={d} fill="none" stroke={C.tinta} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></Svg>
    </Pressable>
  );
  return (
    <View style={s.meses}>
      {flecha(-1, 'M12.5 4l-6 6 6 6', 'Mes anterior', mes <= e.ajustes!.desde)}
      <Texto negrita accessibilityRole="header">{mesLargo(mes)}</Texto>
      {flecha(1, 'M7.5 4l6 6-6 6', 'Mes siguiente', mes >= mesDe(hoy))}
    </View>
  );
}

function textos(r: Resumen, mes: string, hoy: string, sinDatos = false): [string, string] {
  const n = nombreMes(mes);
  if (sinDatos) return [`Te queda para gastar en ${n}`, 'Rellena tus datos y se irá calculando aquí.'];
  if (!r.actual) {
    const media = `Gastaste ${euros(Math.round(r.gastos / diasDe(mes) / 100) * 100)} al día de media.`;
    return [!r.ingresos ? `Te quedaba al acabar ${n}` : `${r.queda < 0 ? 'Gastaste de más' : 'Ahorraste'} en ${n}`, media];
  }
  if (!r.ingresos) return ['Te queda de tus ahorros', ''];
  if (r.queda < 0) return [`Te has pasado en ${n}`, 'Lo que falta sale de tus ahorros.'];
  const dias = diasDe(mes) - diaDe(hoy) + 1;
  return [`Te queda para gastar en ${n}`, dias === 1 ? 'Hoy es el último día del mes.' : `Son ${euros(Math.floor(r.queda / dias / 100) * 100)} al día hasta el ${diasDe(mes)} de ${n}.`];
}
function Cifra({ r, mes, hoy, sinDatos }: { r: Resumen; mes: string; hoy: string; sinDatos?: boolean }) {
  const [arriba, abajo] = textos(r, mes, hoy, sinDatos);
  return (
    <View style={{ paddingHorizontal: 20 }} accessible>
      <Texto>{arriba}</Texto>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={s.cifra}>{euros(r.ingresos ? Math.abs(r.queda) : r.queda)}</Text>
      {abajo ? <Texto suave style={{ fontSize: 16 }}>{abajo}</Texto> : null}
    </View>
  );
}

/* Primera vez */
export function Inicio() {
  const { hoy, cambia } = useCuentas();
  const { top, bottom } = useSafeAreaInsets();
  const [ahorro, ponAhorro] = useState('');
  const [ingreso, ponIngreso] = useState('');
  const [dia, ponDia] = useState(1);
  const [previo, ponPrevio] = useState('');
  const [err, ponErr] = useState('');
  const crea = (d: string): Estado => {
    const m = mesDe(d);
    const i = lee(ingreso) || 0;
    const p = lee(previo) || 0;
    return {
      ajustes: { ahorro: lee(ahorro, true) || 0, desde: m },
      fijos: i ? { sueldo: { t: 'i', nombre: 'Ingreso mensual', cat: null, dia, hist: [{ desde: m, c: i }], hasta: null } } : {},
      meses: p ? { [m]: { previo: { t: 'g', c: p, cat: 'otros', nota: 'Gastado antes de empezar', f: d, n: 0 } } } : {},
    };
  };
  const b = crea(hoy);
  const empieza = () => {
    if ([ahorro, ingreso, previo].some((v, i) => v.trim() && lee(v, !i) === null)) return ponErr('Hay una cantidad que no se entiende. Prueba con algo como 1.200 o 1200,50.');
    if (!b.ajustes!.ahorro && !b.fijos.sueldo) return ponErr('Pon al menos lo que tienes ahorrado o lo que ingresas al mes.');
    cambia(() => crea(hoyIso()));
  };
  const pon = (f: (v: string) => void) => (v: string) => { f(v); ponErr(''); };
  return (
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" style={{ backgroundColor: C.rosa }} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={{ backgroundColor: C.fondo, paddingTop: top + 20, paddingBottom: 26, marginTop: -600, borderTopWidth: 600, borderColor: C.fondo }}>
        <Cifra r={resumen(b, mesDe(hoy), hoy)} mes={mesDe(hoy)} hoy={hoy} sinDatos={!b.ajustes!.ahorro && !b.fijos.sueldo} />
      </View>
      <View style={{ padding: 20, paddingTop: 26, paddingBottom: bottom + 28, gap: 22 }}>
        <Titulo rosa style={{ fontFamily: F.fina, fontSize: 34, lineHeight: 40 }}>¿Con cuánto empiezas?</Titulo>
        <Campo etiqueta="Dinero que tienes ahorrado" dinero placeholder="0" value={ahorro} onChangeText={pon(ponAhorro)} nota="Sin contar lo que ingresas este mes." />
        <Campo etiqueta="Lo que ingresas al mes" dinero placeholder="0" value={ingreso} onChangeText={pon(ponIngreso)} />
        <Dia etiqueta="Día en que cobras" valor={dia} onCambio={ponDia} />
        <Campo etiqueta="Lo que ya has gastado este mes (opcional)" dinero placeholder="0" value={previo} onChangeText={pon(ponPrevio)} />
        <Error texto={err} />
        <Boton texto="Empezar" onPress={empieza} />
      </View>
    </ScrollView>
  );
}

/* Mes */
export function PantallaMes({ irAMovimientos }: { irAMovimientos: () => void }) {
  const { e, mes, hoy, abre, ponFiltro } = useCuentas();
  const r = resumen(e, mes, hoy);
  const n = nombreMes(mes);
  const cats = porCategoria(r.apuntes);
  const dato = (nombre: string, valor: number, nota?: string, onPress?: () => void) => (
    <Pressable disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityHint={onPress ? 'Toca para cambiarlo' : undefined} onPress={onPress} style={({ pressed }) => [s.dato, pressed && { opacity: 0.6 }]}>
      <View style={{ flex: 1 }}>
        <Texto>{nombre}</Texto>
        {nota ? <Texto suave>{nota}</Texto> : null}
        {onPress ? <Texto suave style={{ textDecorationLine: 'underline' }}>Cambiar</Texto> : null}
      </View>
      <Text maxFontSizeMultiplier={1.2} style={s.datoN}>{euros(valor)}</Text>
    </Pressable>
  );
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <Meses />
      <Cifra r={r} mes={mes} hoy={hoy} />
      <View style={{ height: 14 }} />
      <Grafica key={mes} r={r} mes={mes} hoy={hoy} />
      <View style={{ backgroundColor: C.campo, marginTop: 18, paddingVertical: 6 }}>
        <View style={[s.dato, { borderTopWidth: 0 }]}>
          <View style={{ flex: 1 }}>
            <Texto>{r.actual ? 'Dinero que tienes hoy' : `Dinero al acabar ${n}`}</Texto>
            {r.actual && (r.porCobrar || r.porPagar) ? <Texto suave>Con lo pendiente, {euros(r.finDeMes)} a fin de mes</Texto> : null}
          </View>
          <Text maxFontSizeMultiplier={1.2} style={[s.datoN, { fontSize: 32, lineHeight: 38 }]}>{euros(r.total)}</Text>
        </View>
        {dato(`Ahorrado antes de ${n}`, r.ahorro, undefined, () => abre({ tipo: 'ahorro', mes }))}
        {dato(`Ingresos de ${n}`, r.ingresos, r.actual && r.porCobrar ? `${euros(r.porCobrar)} por cobrar` : undefined)}
        {dato(`Gastos de ${n}`, r.gastos, r.actual && r.porPagar ? `${euros(r.porPagar)} por pagar` : undefined)}
      </View>
      <Titulo style={{ margin: 20, marginTop: 32, marginBottom: 8 }}>En qué se va el dinero</Titulo>
      {cats.length ? cats.map(([k, c]) => (
        <Pressable key={k} accessibilityRole="button" accessibilityHint="Toca para ver sus movimientos" onPress={() => { ponFiltro(k); irAMovimientos(); }} style={({ pressed }) => [{ paddingHorizontal: 20, paddingVertical: 8, gap: 6 }, pressed && { opacity: 0.6 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><Texto style={{ flexShrink: 1 }}>{CATEGORIAS[k]}</Texto><Importe>{euros(c, true)}</Importe></View>
          <View style={[s.barra, { width: `${(c / cats[0][1]) * 100}%` }]} />
        </Pressable>
      )) : <Texto suave style={{ marginHorizontal: 20 }}>Cuando apuntes gastos, aquí verás en qué categorías se te va más.</Texto>}
    </ScrollView>
  );
}

/* Movimientos */
export function PantallaMovimientos() {
  const { e, mes, hoy, filtro, ponFiltro, abre } = useCuentas();
  const [busca, ponBusca] = useState('');
  const t = busca.trim().toLowerCase();
  const l = apuntesDe(e, mes)
    .filter((x) => (!filtro || (x.t === 'g' && claveCat(x.cat) === filtro)) && (!t || `${x.nota} ${x.t === 'g' ? nombreCat(x.cat) : 'ingreso'}`.toLowerCase().includes(t)))
    .sort((a, b) => (a.f === b.f ? b.n - a.n : a.f < b.f ? 1 : -1));
  const grupos: { k: string; title: string; data: Apunte[] }[] = [];
  for (const x of l) {
    const k = x.f > hoy ? 'pendiente' : x.f;
    if (grupos.at(-1)?.k !== k) grupos.push({ k, title: k === 'pendiente' ? 'Pendiente este mes' : nombreDia(k, hoy), data: [] });
    grupos.at(-1)!.data.push(x);
  }
  return (
    <SectionList
      sections={grupos}
      keyExtractor={(x) => x.id}
      initialNumToRender={20}
      stickySectionHeadersEnabled={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: 32 }}
      ListHeaderComponent={
        <View>
          <Meses />
          <View style={s.busca}>
            <TextInput accessibilityLabel="Buscar en los movimientos del mes" placeholder={`Buscar en ${nombreMes(mes)}`} placeholderTextColor={C.suave} value={busca} onChangeText={ponBusca} clearButtonMode="while-editing" returnKeyType="search" autoCorrect={false} style={{ color: C.tinta, fontSize: 17, minHeight: 46 }} />
          </View>
          {filtro ? <Enlace style={{ marginHorizontal: 20, marginTop: 6 }} texto={`Solo ${CATEGORIAS[filtro]}. Ver todo`} onPress={() => ponFiltro(null)} /> : null}
        </View>
      }
      ListEmptyComponent={<Texto suave style={{ margin: 20 }}>{t || filtro ? 'No hay ningún movimiento que coincida.' : 'Todavía no has apuntado nada este mes. Toca el botón + para añadir el primero.'}</Texto>}
      renderSectionHeader={({ section: g }) => {
        const gastos = g.data.filter((x) => x.t === 'g');
        return <View style={s.dia}><Texto suave negrita accessibilityRole="header">{g.title}</Texto>{gastos.length > 1 ? <Texto suave negrita>Gastos {euros(suma(gastos, 'g'), true)}</Texto> : null}</View>;
      }}
      renderItem={({ item: x }) => (
        <Linea
          nombre={x.nota || (x.t === 'g' ? nombreCat(x.cat) : 'Ingreso extra')}
          detalle={x.nota ? (x.t === 'g' ? nombreCat(x.cat) : 'Ingreso') + (x.fijo ? ', cada mes' : '') : undefined}
          importe={(x.t === 'i' ? '+' : '') + euros(x.c, true)}
          onPress={() => abre(x.fijo ? { tipo: 'fijo', id: x.id } : { tipo: 'mov', id: x.id, mes })}
        />
      )}
    />
  );
}

/* Fijos */
export function PantallaFijos() {
  const { e, hoy, abre, empiezaDeCero } = useCuentas();
  const m = mesDe(hoy);
  const activos = Object.entries(e.fijos).filter(([id, x]) => id !== 'sueldo' && !(x.hasta && x.hasta < m)).sort((a, b) => a[1].dia - b[1].dia);
  const sueldo = e.fijos.sueldo;
  const importe = (x: typeof sueldo) => importeEn(x, m) ?? x.hist[0];
  const total = activos.reduce((a, [, x]) => a + (importeEn(x, m)?.c ?? 0), 0);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <Titulo style={s.tit}>Lo que ingresas al mes</Titulo>
      <Linea nombre={sueldo ? sueldo.nombre : 'Añadir ingreso mensual'} detalle={sueldo ? `Lo cobras el día ${sueldo.dia}` : undefined} importe={sueldo ? '+' + euros(importe(sueldo).c, true) : ''} onPress={() => abre({ tipo: 'fijo', id: 'sueldo' })} />
      <Titulo style={[s.tit, { marginTop: 36 }]}>Gastos de cada mes</Titulo>
      {activos.length ? activos.map(([id, x]) => {
        const h = importe(x);
        return <Linea key={id} nombre={x.nombre} detalle={`Lo pagas el día ${x.dia}${h.desde > m ? `, desde ${nombreMes(h.desde)}` : ''}${x.hasta ? ', último mes' : ''}`} importe={euros(h.c, true)} onPress={() => abre({ tipo: 'fijo', id })} />;
      }) : <Texto suave style={{ marginHorizontal: 20 }}>Añade el alquiler, la luz o tus suscripciones una vez y se descontarán solos cada mes.</Texto>}
      {activos.length > 1 ? <View style={s.total}><Texto suave>En total este mes</Texto><Importe>{euros(total, true)}</Importe></View> : null}
      <Pressable accessibilityRole="button" onPress={() => abre({ tipo: 'fijo', id: null })} style={({ pressed }) => [s.anade, pressed && { opacity: 0.6 }]}><Texto negrita>Añadir gasto fijo</Texto></Pressable>
      <View style={{ marginTop: 44, marginHorizontal: 20 }}>
        <Enlace texto="Privacidad" onPress={() => abre({ tipo: 'privacidad' })} />
        <Enlace texto="Borrar todo y empezar de cero" onPress={() => confirma('¿Borrar todas tus cuentas?', 'Se borran el ahorro, los ingresos, los gastos fijos y todos los movimientos. No se puede deshacer.', 'Borrar todo', empiezaDeCero)} />
      </View>
    </ScrollView>
  );
}

/* Mes a mes */
export function PantallaHistorial({ irAMes }: { irAMes: () => void }) {
  const { e, hoy, ponMes } = useCuentas();
  const ms: string[] = [];
  for (let k = mesDe(hoy); k >= e.ajustes!.desde && ms.length < 60; k = sumaMes(k, -1)) ms.push(k);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <Titulo style={s.tit}>Mes a mes</Titulo>
      {ms.map((k) => {
        const r = resumen(e, k, hoy);
        const d = r.ingresos - r.gastos;
        return (
          <Pressable key={k} accessibilityRole="button" accessibilityHint="Toca para ver el mes" onPress={() => { ponMes(k); irAMes(); }} style={({ pressed }) => [s.mes, pressed && { backgroundColor: C.campo }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <Texto negrita>{mesLargo(k)}</Texto>
              <Importe>{d < 0 ? 'Faltaron' : r.actual ? 'Quedan' : 'Ahorraste'} {euros(Math.abs(d))}</Importe>
            </View>
            <View style={s.pista}><View style={[s.barra, { width: `${r.ingresos ? Math.min(100, (r.gastos / r.ingresos) * 100) : r.gastos ? 100 : 0}%` }]} /></View>
            <Texto suave>Gastado {euros(r.gastos)} de {euros(r.ingresos)}</Texto>
          </Pressable>
        );
      })}
      {ms.length < 2 ? <Texto suave style={{ margin: 20 }}>Cuando pase el mes, aquí podrás comparar lo que gastas y lo que ahorras.</Texto> : null}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  meses: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, marginBottom: 10 },
  flecha: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  cifra: { fontFamily: F.fina, fontSize: 76, lineHeight: 88, letterSpacing: -2, color: C.tinta },
  dato: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 12, minHeight: 56, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.apagado },
  datoN: { fontFamily: F.fina, fontSize: 26, lineHeight: 32, color: C.tinta },
  barra: { height: 12, minWidth: 3, backgroundColor: C.rosa, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  pista: { height: 12, backgroundColor: C.pista, borderTopRightRadius: 4, borderBottomRightRadius: 4, overflow: 'hidden' },
  busca: { marginHorizontal: 20, paddingHorizontal: 14, borderRadius: 12, backgroundColor: C.campo },
  dia: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 8 },
  tit: { marginHorizontal: 20, marginTop: 14, marginBottom: 12 },
  total: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.apagado },
  anade: { alignSelf: 'flex-start', margin: 20, minHeight: 48, paddingHorizontal: 20, borderRadius: 24, borderWidth: 1.5, borderColor: C.rosa, justifyContent: 'center' },
  mes: { paddingHorizontal: 20, paddingVertical: 14, gap: 8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.apagado },
});
