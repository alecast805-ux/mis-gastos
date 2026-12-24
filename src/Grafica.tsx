import React, { useState } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { euros, nombreMes, serie, type Resumen } from './cuentas';
import { C, F, Texto } from './ui';

/** Lo que queda cada día del mes, con el ritmo que llevaría a cero el último día. */
export function Grafica({ r, mes, hoy, alto = 210 }: { r: Resumen; mes: string; hoy: string; alto?: number }) {
  const [W, ancho] = useState(0);
  const [sel, senala] = useState<number | null>(null);
  const z = serie(r, mes, hoy);
  const qs = z.puntos.map((p) => p.q);
  const lo = Math.min(0, ...qs);
  const top = Math.max(...qs);
  const hi = top > 0 ? top : lo < 0 ? -lo * 0.15 : 100000;
  const bruto = (hi - lo) / 100 / 4;
  const e10 = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 2.5, 5, 10].map((k) => k * e10).find((k) => k >= bruto)! * 100;
  const L = 64, R = W - 20, T = 12, B = alto - 26;
  const x = (d: number) => L + ((R - L) * d) / z.dias;
  const y = (q: number) => T + ((B - T) * (hi - q)) / (hi - lo);
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / paso) * paso; t <= hi; t += paso) ticks.push(t);
  const fin = z.puntos[z.puntos.length - 1];
  const linea = z.puntos.map((p, i) => (i ? `H${x(p.d)}V${y(p.q)}` : `M${x(0)} ${y(p.q)}`)).join('');
  const p = sel === null ? null : z.puntos[Math.min(sel, z.puntos.length - 1)];
  const dedo = (e: GestureResponderEvent) => {
    const d = Math.round(((e.nativeEvent.locationX - L) / (R - L)) * z.dias);
    senala(Math.max(1, Math.min(fin.d, d)));
  };
  const mueve = (n: number) => senala((v) => Math.max(1, Math.min(fin.d, (v ?? fin.d) + n)));
  const ritmo = (d: number) => euros(Math.round((z.inicio * (1 - d / z.dias)) / 100) * 100);
  const deQue = p ? `${p.d} de ${nombreMes(mes)}: te quedan ${euros(p.q)}. Gastaste ${euros(p.g)}.` : '';

  return (
    <View>
      <View style={{ minHeight: 44, paddingHorizontal: 20, justifyContent: 'center' }}>
        {p ? (
          <Texto suave><Texto negrita style={{ fontSize: 15, lineHeight: 20 }}>{p.d} de {nombreMes(mes)}: {euros(p.q)}</Texto>{`  Gastaste ${euros(p.g)}${z.conRitmo ? `. Ritmo: ${ritmo(p.d)}` : ''}`}</Texto>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 2 }}>
            <Leyenda texto="Lo que te queda" />
            {z.conRitmo ? <Leyenda texto="Ritmo hasta fin de mes" rayas /> : null}
          </View>
        )}
      </View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`Gráfica de lo que te queda cada día en ${nombreMes(mes)}. Empieza en ${euros(z.inicio)} y está en ${euros(fin.q)}.`}
        accessibilityValue={{ text: deQue }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => mueve(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        onLayout={(e) => ancho(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={dedo}
        onResponderMove={dedo}
        onResponderRelease={() => senala(null)}
        onResponderTerminate={() => senala(null)}
        style={{ height: alto }}
      >
        {W > 0 ? (
          <Svg width={W} height={alto} pointerEvents="none">
            {ticks.map((t) => <Line key={t} x1={L} x2={R} y1={y(t)} y2={y(t)} stroke={t ? '#33223d' : '#6a5480'} strokeWidth={1} />)}
            {ticks.map((t) => <SvgText key={t} x={L - 8} y={y(t) + 4.5} fill={C.suave} fontFamily={F.normal} fontSize={13} textAnchor="end">{euros(Math.round(t))}</SvgText>)}
            {[1, 10, 20, z.dias].filter((d) => !r.actual || Math.abs(x(d) - x(fin.d)) > 30).map((d) => <SvgText key={d} x={x(d)} y={alto - 6} fill={C.suave} fontFamily={F.normal} fontSize={13} textAnchor="middle">{d}</SvgText>)}
            {r.actual ? <SvgText x={Math.min(x(fin.d), W - 18)} y={alto - 6} fill={C.tinta} fontFamily={F.media} fontSize={13} textAnchor="middle">hoy</SvgText> : null}
            <Path d={`${linea}V${y(0)}H${x(0)}Z`} fill={C.rosa} opacity={0.12} />
            {z.conRitmo ? <Line x1={x(0)} y1={y(z.inicio)} x2={x(z.dias)} y2={y(0)} stroke={C.suave} strokeWidth={1.5} strokeDasharray="6 4" /> : null}
            <Path d={linea} fill="none" stroke={C.rosa} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {p ? <Line x1={x(p.d)} x2={x(p.d)} y1={T} y2={B} stroke={C.tinta} strokeWidth={1} opacity={0.5} /> : null}
            <Circle cx={x(fin.d)} cy={y(fin.q)} r={5.5} fill={C.rosa} stroke={C.fondo} strokeWidth={2} />
            {p ? <Circle cx={x(p.d)} cy={y(p.q)} r={5} fill={C.tinta} stroke={C.fondo} strokeWidth={2} /> : null}
          </Svg>
        ) : null}
      </View>
    </View>
  );
}
const Leyenda = ({ texto, rayas }: { texto: string; rayas?: boolean }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
    <Svg width={20} height={4}><Line x1={0} x2={20} y1={2} y2={2} stroke={rayas ? C.suave : C.rosa} strokeWidth={2} strokeDasharray={rayas ? '5 3' : undefined} /></Svg>
    <Texto suave>{texto}</Texto>
  </View>
);
