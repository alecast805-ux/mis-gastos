import { InterTight_300Light } from '@expo-google-fonts/inter-tight/300Light';
import { InterTight_400Regular } from '@expo-google-fonts/inter-tight/400Regular';
import { InterTight_500Medium } from '@expo-google-fonts/inter-tight/500Medium';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { type Contexto, Ctx, type QueHoja } from './src/contexto';
import { type Estado, hoyIso, mesDe, VACIO } from './src/cuentas';
import { borraTodo, carga, guarda } from './src/guardado';
import { alerta, Hojas } from './src/Hojas';
import { Inicio, PantallaFijos, PantallaHistorial, PantallaMes, PantallaMovimientos } from './src/pantallas';
import { Boton, C, Enlace, Texto, Titulo } from './src/ui';

SplashScreen.preventAutoHideAsync();

const PESTANAS = [
  { id: 'mes', nombre: 'Mes', d: 'M3 5h5v5h6v5h7v4H3z' },
  { id: 'movs', nombre: 'Movimientos', d: 'M4 6h16M4 12h16M4 18h10' },
  { id: 'fijos', nombre: 'Fijos', d: 'M20 11a8 8 0 0 0-14.3-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14.3 4L20 15M20 20v-5h-5' },
  { id: 'historial', nombre: 'Meses', d: 'M5 20v-7M12 20V5M19 20v-11' },
] as const;
type Pestana = (typeof PESTANAS)[number]['id'];

export default function App() {
  const [fuentes, errFuentes] = useFonts({ InterTight_300Light, InterTight_400Regular, InterTight_500Medium });
  return <SafeAreaProvider style={{ backgroundColor: C.fondo }}><StatusBar style="light" />{fuentes || errFuentes ? <Cuentas /> : null}</SafeAreaProvider>;
}

function Cuentas() {
  const { top } = useSafeAreaInsets();
  const [e, ponE] = useState<Estado>(VACIO);
  const [fase, ponFase] = useState<'cargando' | 'lista' | 'error'>('cargando');
  const [hoy, ponHoy] = useState(hoyIso);
  const [vista, ponVista] = useState<string | null>(null); // null: el mes actual, aunque cambie
  const [filtro, ponFiltro] = useState<string | null>(null);
  const [pestana, ve] = useState<Pestana>('mes');
  const [hoja, ponHoja] = useState<{ que: QueHoja | null; abierta: boolean; vez: number }>({ que: null, abierta: false, vez: 0 });
  const [aviso, ponAviso] = useState<{ texto: string; deshacer?: () => void } | null>(null);
  const ultimo = useRef(VACIO);
  const cola = useRef<Promise<unknown>>(Promise.resolve());
  const mes = vista ?? mesDe(hoy);

  const lee = useCallback(() => {
    ponFase('cargando');
    carga().then((x) => { ultimo.current = x; ponE(x); ponFase('lista'); }, (err) => { console.error(err); ponFase('error'); }).finally(() => SplashScreen.hideAsync());
  }, []);
  useEffect(lee, [lee]);
  useEffect(() => {
    const s = AppState.addEventListener('change', (a) => a === 'active' && ponHoy(hoyIso()));
    return () => s.remove();
  }, []);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => ponAviso(null), 8000);
    return () => clearTimeout(t);
  }, [aviso]);

  // Los cambios se guardan de uno en uno y solo se muestran cuando ya están escritos.
  const cambia = useCallback<Contexto['cambia']>((f) => {
    const p = cola.current.then(async () => {
      const x = f(ultimo.current);
      await guarda(ultimo.current, x);
      ultimo.current = x;
      ponE(x);
      return true;
    }).catch((err) => {
      console.error(err);
      alerta('No se ha podido guardar', 'Comprueba que queda espacio en el iPhone y prueba otra vez.');
      return false;
    });
    cola.current = p;
    return p;
  }, []);

  const ctx = useMemo<Contexto>(() => ({
    e, hoy, mes, filtro, ponFiltro, cambia,
    ponMes: (m) => ponVista(m === mesDe(hoyIso()) ? null : m),
    abre: (que) => { ponHoy(hoyIso()); ponAviso(null); ponHoja((h) => ({ que, abierta: true, vez: h.vez + 1 })); },
    cierra: () => ponHoja((h) => ({ ...h, abierta: false })),
    avisa: (texto, deshacer) => {
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      AccessibilityInfo.announceForAccessibility(texto);
      ponAviso({ texto, deshacer });
    },
    empiezaDeCero: () => {
      cola.current = cola.current.then(borraTodo).then(() => { ultimo.current = VACIO; ponE(VACIO); ponVista(null); ponFiltro(null); ponAviso(null); ve('mes'); })
        .catch((err) => { console.error(err); alerta('No se ha podido borrar', 'Prueba otra vez.'); });
    },
  }), [e, hoy, mes, filtro, cambia]);

  if (fase === 'cargando') return null;
  if (fase === 'error')
    return (
      <View style={{ flex: 1, backgroundColor: C.rosa, padding: 24, paddingTop: top + 40, gap: 16 }}>
        <Titulo rosa>No se han podido abrir tus cuentas</Titulo>
        <Texto rosa>Tus datos siguen en el iPhone, no se ha borrado nada.</Texto>
        <Boton texto="Volver a intentarlo" onPress={lee} />
      </View>
    );
  return (
    <Ctx.Provider value={ctx}>
      {!e.ajustes ? <Inicio /> : (
        <View style={{ flex: 1, backgroundColor: C.fondo, paddingTop: top }}>
          <View style={{ flex: 1 }}>
            {pestana === 'mes' ? <PantallaMes irAMovimientos={() => ve('movs')} /> : pestana === 'movs' ? <PantallaMovimientos /> : pestana === 'fijos' ? <PantallaFijos /> : <PantallaHistorial irAMes={() => ve('mes')} />}
            {aviso ? (
              <View style={s.aviso}>
                <Texto rosa style={{ flex: 1 }}>{aviso.texto}</Texto>
                {aviso.deshacer ? <Enlace rosa style={{ alignSelf: 'center' }} texto="Deshacer" onPress={() => { aviso.deshacer!(); ponAviso(null); }} /> : null}
              </View>
            ) : null}
          </View>
          <Barra pestana={pestana} ve={(p) => { if (p !== 'movs') ponFiltro(null); ve(p); }} anade={() => ctx.abre({ tipo: 'apuntar' })} />
        </View>
      )}
      <Hojas {...{ hoja: hoja.que, abierta: hoja.abierta, vez: hoja.vez }} />
    </Ctx.Provider>
  );
}

function Barra({ pestana, ve, anade }: { pestana: Pestana; ve: (p: Pestana) => void; anade: () => void }) {
  const { bottom } = useSafeAreaInsets();
  const boton = ({ id, nombre, d }: (typeof PESTANAS)[number]) => {
    const color = id === pestana ? C.tinta : C.suave;
    return (
      <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: id === pestana }} onPress={() => ve(id)} style={s.pest}>
        <Svg width={24} height={24} viewBox="0 0 24 24"><Path d={d} fill={id === 'mes' && id === pestana ? color : 'none'} stroke={color} strokeWidth={id === pestana ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round" /></Svg>
        <Texto maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 12, lineHeight: 16, color, fontWeight: id === pestana ? '600' : '400' }}>{nombre}</Texto>
      </Pressable>
    );
  };
  return (
    <View accessibilityRole="tablist" style={[s.barra, { paddingBottom: Math.max(bottom - 6, 8) }]}>
      {PESTANAS.slice(0, 2).map(boton)}
      <Pressable accessibilityRole="button" accessibilityLabel="Apuntar gasto o ingreso" onPress={anade} style={({ pressed }) => [s.mas, pressed && { opacity: 0.7 }]}>
        <Svg width={28} height={28} viewBox="0 0 24 24"><Path d="M12 4.5v15M4.5 12h15" stroke={C.tintaRosa} strokeWidth={2.4} strokeLinecap="round" /></Svg>
      </Pressable>
      {PESTANAS.slice(2).map(boton)}
    </View>
  );
}

const s = StyleSheet.create({
  barra: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.campo, paddingTop: 8, paddingHorizontal: 4 },
  pest: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 3 },
  mas: { width: 58, height: 58, borderRadius: 29, backgroundColor: C.rosa, alignItems: 'center', justifyContent: 'center', marginHorizontal: 6 },
  aviso: { position: 'absolute', left: 14, right: 14, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingHorizontal: 18, borderRadius: 16, backgroundColor: C.tinta },
});
