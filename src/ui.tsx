import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type TextProps } from 'react-native';
import { CATEGORIAS } from './cuentas';

export const C = {
  fondo: '#1a0f1f', campo: '#271830', raya: '#3d2b48', pista: '#4b3759',
  tinta: '#ffffff', suave: '#bcabcf', apagado: '#8f7aa8',
  rosa: '#ff8fa3', tintaRosa: '#1a0f1f', suaveRosa: '#3b1f38',
};
export const F = { fina: 'InterTight_300Light', normal: 'InterTight_400Regular', media: 'InterTight_500Medium' };

type T = TextProps & { suave?: boolean; negrita?: boolean; rosa?: boolean };
export const Texto = ({ suave, negrita, rosa, style, ...p }: T) => (
  <Text {...p} style={[{ fontSize: 16, lineHeight: 22, color: rosa ? (suave ? C.suaveRosa : C.tintaRosa) : suave ? C.suave : C.tinta }, suave && { fontSize: 15, lineHeight: 20 }, negrita && { fontWeight: '600' }, style]} />
);
export const Titulo = ({ rosa, style, ...p }: T) => (
  <Text accessibilityRole="header" {...p} style={[{ fontFamily: F.normal, fontSize: 26, lineHeight: 31, color: rosa ? C.tintaRosa : C.tinta }, style]} />
);
export const Importe = ({ style, ...p }: TextProps) => <Texto negrita {...p} style={[{ fontVariant: ['tabular-nums'] }, style]} />;

export function Enlace({ texto, rosa, onPress, style }: { texto: string; rosa?: boolean; onPress: () => void; style?: object }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.enlace, { opacity: pressed ? 0.5 : 1 }, style]}>
      <Texto rosa={rosa} style={{ textDecorationLine: 'underline' }}>{texto}</Texto>
    </Pressable>
  );
}
export function Boton({ texto, onPress, apagado }: { texto: string; onPress: () => void; apagado?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={apagado} onPress={onPress} style={({ pressed }) => [s.boton, { opacity: pressed || apagado ? 0.7 : 1 }]}>
      <Texto negrita>{texto}</Texto>
    </Pressable>
  );
}
export function Chip({ texto, puesto, onPress, discontinuo, radio = true }: { texto: string; puesto?: boolean; onPress: () => void; discontinuo?: boolean; radio?: boolean }) {
  return (
    <Pressable
      accessibilityRole={radio ? 'radio' : 'button'}
      accessibilityState={radio ? { checked: !!puesto } : undefined}
      onPress={onPress}
      style={({ pressed }) => [s.chip, discontinuo && { borderStyle: 'dashed' }, puesto && { backgroundColor: C.tintaRosa }, pressed && { opacity: 0.6 }]}
    >
      <Texto rosa={!puesto} style={{ fontSize: 15 }}>{texto}</Texto>
    </Pressable>
  );
}
export const Etiqueta = ({ children }: { children: string }) => <Texto rosa negrita style={{ fontSize: 15 }}>{children}</Texto>;

type CampoP = TextInputProps & { etiqueta: string; dinero?: boolean; grande?: boolean; nota?: string; ref?: React.Ref<React.ComponentRef<typeof TextInput>> };
export function Campo({ etiqueta, dinero, grande, nota, ref, style, ...p }: CampoP) {
  const t = grande ? 54 : dinero ? 30 : 18;
  return (
    <View style={{ gap: 2 }}>
      <Etiqueta>{etiqueta}</Etiqueta>
      <View style={s.campo}>
        <TextInput
          ref={ref}
          accessibilityLabel={etiqueta}
          keyboardType={dinero ? 'decimal-pad' : 'default'}
          placeholderTextColor="#1a0f1f99"
          selectionColor={C.tintaRosa}
          cursorColor={C.tintaRosa}
          maxFontSizeMultiplier={1.3}
          {...p}
          style={[{ flex: 1, minWidth: 0, minHeight: grande ? 70 : 48, fontSize: t, color: C.tintaRosa, paddingVertical: 4 }, dinero && { fontFamily: F.fina }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object), style]}
        />
        {dinero ? <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: F.fina, fontSize: t, color: C.tintaRosa }}>€</Text> : null}
      </View>
      {nota ? <Texto rosa suave>{nota}</Texto> : null}
    </View>
  );
}
export const Fila = ({ children }: { children: React.ReactNode }) => <View style={s.chips}>{children}</View>;

export const Categorias = ({ valor, onCambio }: { valor: string | null; onCambio: (c: string) => void }) => (
  <View style={{ gap: 8 }}>
    <Etiqueta>Categoría</Etiqueta>
    <Fila>{Object.entries(CATEGORIAS).map(([k, v]) => <Chip key={k} texto={v} puesto={valor === k} onPress={() => onCambio(k)} />)}</Fila>
  </View>
);

/** Día del mes: se abre como una cuadrícula de 31 días. */
export function Dia({ etiqueta, valor, onCambio }: { etiqueta: string; valor: number; onCambio: (d: number) => void }) {
  const [abierto, abre] = useState(false);
  return (
    <View style={{ gap: 2 }}>
      <Etiqueta>{etiqueta}</Etiqueta>
      <Pressable accessibilityRole="button" accessibilityLabel={`${etiqueta}: día ${valor}`} accessibilityState={{ expanded: abierto }} onPress={() => abre(!abierto)} style={[s.campo, { minHeight: 48, justifyContent: 'space-between' }]}>
        <Texto rosa style={{ fontSize: 18 }}>Día {valor}</Texto>
        <Texto rosa>{abierto ? 'Cerrar' : 'Cambiar'}</Texto>
      </Pressable>
      {abierto ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
          {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
            <Pressable key={d} accessibilityRole="button" accessibilityLabel={`Día ${d}`} accessibilityState={{ selected: d === valor }} onPress={() => { onCambio(d); abre(false); }} style={s.dia}>
              <View style={[s.diaIn, d === valor && { backgroundColor: C.tintaRosa }]}><Texto rosa={d !== valor} maxFontSizeMultiplier={1.2}>{d}</Texto></View>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
export const Error = ({ texto }: { texto: string }) => (texto ? <Texto rosa negrita accessibilityLiveRegion="polite" accessibilityRole="alert">{texto}</Texto> : null);

/** Fila de lista: nombre, detalle debajo e importe a la derecha. */
export function Linea({ nombre, detalle, importe, onPress }: { nombre: string; detalle?: string; importe: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityHint="Toca para cambiarlo" onPress={onPress} style={({ pressed }) => [s.linea, pressed && { backgroundColor: C.campo }]}>
      <View style={{ flex: 1 }}>
        <Texto>{nombre}</Texto>
        {detalle ? <Texto suave>{detalle}</Texto> : null}
      </View>
      <Importe>{importe}</Importe>
    </Pressable>
  );
}

const s = StyleSheet.create({
  enlace: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  boton: { minHeight: 52, borderRadius: 26, paddingHorizontal: 26, justifyContent: 'center', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: C.tintaRosa },
  chip: { minHeight: 44, paddingHorizontal: 14, borderWidth: 1.5, borderColor: C.tintaRosa, borderRadius: 22, justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  campo: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 2, borderColor: C.tintaRosa },
  dia: { width: '14.28%', height: 46, alignItems: 'center', justifyContent: 'center' },
  diaIn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  linea: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, paddingVertical: 8, paddingHorizontal: 20, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.apagado },
});
