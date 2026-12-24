import React, { useRef, useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type QueHoja, useCuentas } from './contexto';
import {
  ayerDe, cambiaImporte, claveCat, errorFecha, euros, hoyIso, importeEn, lee, mesDe, mesLargo, netoAntes, nombreCat, nombreMes,
  nuevoId, paraCampo, ponFijo, ponMov, quitaMov, repetidos, resumen, sumaMes, ultimoMes, type Fijo, type Tipo,
} from './cuentas';
import { Fecha } from './Fecha';
import { Privacidad } from './Privacidad';
import { C, Campo, Categorias, Chip, Dia, Enlace, Error, Etiqueta, F, Fila, Texto, Titulo } from './ui';

const CANTIDAD = 'Escribe una cantidad, por ejemplo 12,50.';

export function alerta(titulo: string, texto: string) {
  if (Platform.OS === 'web') window.alert(`${titulo}\n${texto}`);
  else Alert.alert(titulo, texto);
}
export function confirma(titulo: string, texto: string, si: string, hazlo: () => void) {
  if (Platform.OS === 'web') return void (window.confirm(`${titulo}\n${texto}`) && hazlo());
  Alert.alert(titulo, texto, [{ text: 'Cancelar', style: 'cancel' }, { text: si, style: 'destructive', onPress: hazlo }]);
}

export function Hojas({ hoja, abierta, vez }: { hoja: QueHoja | null; abierta: boolean; vez: number }) {
  const { cierra } = useCuentas();
  return (
    <Modal visible={abierta} animationType="slide" presentationStyle="pageSheet" allowSwipeDismissal onRequestClose={cierra}>
      {hoja ? <Contenido key={vez} hoja={hoja} /> : null}
    </Modal>
  );
}
function Contenido({ hoja }: { hoja: QueHoja }) {
  switch (hoja.tipo) {
    case 'apuntar': return <Apuntar />;
    case 'mov': return <EditaMov id={hoja.id} mes={hoja.mes} />;
    case 'fijo': return <EditaFijo id={hoja.id} />;
    case 'ahorro': return <EditaAhorro mes={hoja.mes} />;
    case 'privacidad': return <Hoja titulo="Privacidad"><Privacidad /></Hoja>;
  }
}

function Hoja({ titulo, accion, onAccion, children }: { titulo: string; accion?: string; onAccion?: () => void; children: React.ReactNode }) {
  const { cierra } = useCuentas();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.rosa }}>
      <View style={[s.cab, Platform.OS === 'web' && { paddingTop: top + 12 }]}>
        <Enlace rosa texto={accion ? 'Cancelar' : 'Cerrar'} onPress={cierra} />
        {accion ? (
          <Pressable accessibilityRole="button" onPress={onAccion} style={({ pressed }) => [s.accion, pressed && { opacity: 0.7 }]}><Texto negrita>{accion}</Texto></Pressable>
        ) : null}
      </View>
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: bottom + 32, gap: 24 }}>
        <Titulo rosa style={{ fontFamily: F.fina, fontSize: 34, lineHeight: 40 }}>{titulo}</Titulo>
        {children}
      </ScrollView>
    </View>
  );
}

function Apuntar() {
  const { e, hoy, cambia, cierra, avisa, ponMes, ponFiltro } = useCuentas();
  const [t, ponT] = useState<Tipo>('g');
  const [cant, ponCant] = useState('');
  const [cat, ponCat] = useState<string | null>(null);
  const [nota, ponNota] = useState('');
  const [cuando, ponCuando] = useState<'hoy' | 'ayer' | 'otro'>('hoy');
  const [otra, ponOtra] = useState(hoy);
  const [err, ponErr] = useState('');
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  const rep = t === 'g' ? repetidos(e) : [];

  const anade = async () => {
    const c = lee(cant);
    if (!c) { ref.current?.focus(); return ponErr(CANTIDAD); }
    if (t === 'g' && !cat) return ponErr('Elige una categoría.');
    const ahora = hoyIso(); // la app puede llevar abierta desde ayer
    const f = cuando === 'hoy' ? ahora : cuando === 'ayer' ? ayerDe(ahora) : otra;
    const mal = errorFecha(f, e, ahora);
    if (mal) return ponErr(mal);
    const id = nuevoId();
    if (!(await cambia((x) => ponMov(x, id, { t, c, cat: t === 'g' ? cat : null, nota: nota.trim(), f, n: Date.now() })))) return;
    ponMes(mesDe(f));
    ponFiltro(null);
    cierra();
    avisa(t === 'g' ? `${euros(c)} en ${nombreCat(cat)}` : `${euros(c)} de ingreso extra`, () => cambia((x) => quitaMov(x, id, mesDe(f))));
  };

  return (
    <Hoja titulo={t === 'g' ? 'Nuevo gasto' : 'Ingreso extra'} accion="Añadir" onAccion={anade}>
      <Fila>
        <Chip texto="Gasto" puesto={t === 'g'} onPress={() => { ponT('g'); ponErr(''); }} />
        <Chip texto="Ingreso extra" puesto={t === 'i'} onPress={() => { ponT('i'); ponErr(''); }} />
      </Fila>
      <Campo ref={ref} etiqueta="Cantidad" dinero grande autoFocus placeholder="0,00" value={cant} onChangeText={(v) => { ponCant(v); ponErr(''); }} />
      <Error texto={err} />
      {rep.length ? (
        <View style={{ gap: 8 }}>
          <Etiqueta>Repetir</Etiqueta>
          <Fila>{rep.map((x) => <Chip key={x.nota + x.c + x.cat} radio={false} discontinuo texto={`${x.nota}, ${euros(x.c)}`} onPress={() => { ponCant(paraCampo(x.c)); ponCat(claveCat(x.cat)); ponNota(x.nota); ponErr(''); }} />)}</Fila>
        </View>
      ) : null}
      {t === 'g' ? <Categorias valor={cat} onCambio={(c) => { ponCat(c); ponErr(''); }} /> : null}
      <Campo etiqueta="Concepto (opcional)" maxLength={60} placeholder={t === 'g' ? 'Café, gasolina, cena…' : 'Regalo, venta, horas extra…'} value={nota} onChangeText={ponNota} returnKeyType="done" />
      <View style={{ gap: 8 }}>
        <Etiqueta>Cuándo</Etiqueta>
        <Fila>
          <Chip texto="Hoy" puesto={cuando === 'hoy'} onPress={() => ponCuando('hoy')} />
          <Chip texto="Ayer" puesto={cuando === 'ayer'} onPress={() => ponCuando('ayer')} />
          <Chip texto="Otro día" puesto={cuando === 'otro'} onPress={() => ponCuando('otro')} />
        </Fila>
        {cuando === 'otro' ? <Fecha valor={otra} min={`${e.ajustes!.desde}-01`} max={hoy} onCambio={ponOtra} /> : null}
      </View>
    </Hoja>
  );
}

function EditaMov({ id, mes }: { id: string; mes: string }) {
  const { e, hoy, cambia, cierra, avisa } = useCuentas();
  const [x] = useState(() => e.meses[mes]?.[id]);
  const [cant, ponCant] = useState(x ? paraCampo(x.c) : '');
  const [cat, ponCat] = useState(claveCat(x?.cat ?? null));
  const [nota, ponNota] = useState(x?.nota ?? '');
  const [f, ponF] = useState(x?.f ?? hoy);
  const [err, ponErr] = useState('');
  if (!x) return null;
  const guarda = async () => {
    const c = lee(cant);
    if (!c) return ponErr(CANTIDAD);
    const mal = errorFecha(f, e, hoyIso());
    if (mal) return ponErr(mal);
    if (await cambia((q) => ponMov(q, id, { ...x, c, f, nota: nota.trim(), cat: x.t === 'g' ? cat : null }, mes))) cierra();
  };
  const borra = async () => {
    if (!(await cambia((q) => quitaMov(q, id, mes)))) return;
    cierra();
    avisa('Movimiento borrado', () => cambia((q) => ponMov(q, id, x)));
  };
  return (
    <Hoja titulo={x.t === 'g' ? 'Cambiar gasto' : 'Cambiar ingreso'} accion="Guardar" onAccion={guarda}>
      <Campo etiqueta="Cantidad" dinero grande value={cant} onChangeText={(v) => { ponCant(v); ponErr(''); }} />
      <Error texto={err} />
      {x.t === 'g' ? <Categorias valor={cat} onCambio={ponCat} /> : null}
      <Campo etiqueta="Concepto" maxLength={60} value={nota} onChangeText={ponNota} returnKeyType="done" />
      <View style={{ gap: 8 }}><Etiqueta>Fecha</Etiqueta><Fecha valor={f} min={`${e.ajustes!.desde}-01`} max={hoy} onCambio={ponF} /></View>
      <Enlace rosa texto="Borrar movimiento" onPress={borra} />
    </Hoja>
  );
}

/** id null crea un gasto fijo; 'sueldo' es el ingreso mensual, exista ya o no. */
function EditaFijo({ id }: { id: string | null }) {
  const { e, hoy, cambia, cierra, avisa } = useCuentas();
  const m = mesDe(hoy);
  const [x] = useState<Fijo | undefined>(() => (id ? e.fijos[id] : undefined));
  const t: Tipo = x ? x.t : id === 'sueldo' ? 'i' : 'g';
  const actual = x && (importeEn(x, m) ?? x.hist[0]);
  const [nombre, ponNombre] = useState(x?.nombre ?? (t === 'i' ? 'Ingreso mensual' : ''));
  const [cant, ponCant] = useState(actual?.c ? paraCampo(actual.c) : '');
  const [dia, ponDia] = useState(x?.dia ?? 1);
  const [cat, ponCat] = useState(claveCat(x ? x.cat : 'casa'));
  const [ini, ponIni] = useState(0);
  const [err, ponErr] = useState('');
  const desde = x ? (x.hist[0].desde > m ? x.hist[0].desde : m) : sumaMes(m, ini);

  const guarda = async () => {
    const c = lee(cant);
    if (!nombre.trim()) return ponErr('Ponle un nombre.');
    if (c === null || (!c && t === 'g')) return ponErr(CANTIDAD);
    const hist = x && importeEn(x, desde)?.c === c ? x.hist : cambiaImporte(x?.hist ?? [], desde, c);
    const y: Fijo = { t, nombre: nombre.trim(), cat: t === 'g' ? cat : null, dia, hist, hasta: x?.hasta ?? null };
    if (await cambia((q) => ponFijo(q, id ?? nuevoId(), y))) cierra();
  };
  const para = async () => {
    const hasta = ultimoMes(x!, hoyIso());
    if (!(await cambia((q) => ponFijo(q, id!, { ...x!, hasta })))) return;
    cierra();
    avisa(`${x!.nombre} deja de contar desde ${nombreMes(sumaMes(hasta, 1))}`, () => cambia((q) => ponFijo(q, id!, x!)));
  };
  const borra = async () => {
    if (!(await cambia((q) => ponFijo(q, id!, null)))) return;
    cierra();
    avisa(`${x!.nombre} borrado`, () => cambia((q) => ponFijo(q, id!, x!)));
  };
  return (
    <Hoja titulo={t === 'i' ? 'Ingreso mensual' : x ? 'Cambiar gasto fijo' : 'Nuevo gasto fijo'} accion="Guardar" onAccion={guarda}>
      {t === 'g' ? <Campo etiqueta="Nombre" maxLength={60} autoFocus={!x} placeholder="Alquiler, luz, gimnasio…" value={nombre} onChangeText={(v) => { ponNombre(v); ponErr(''); }} returnKeyType="done" /> : null}
      <Campo etiqueta={t === 'i' ? 'Lo que ingresas al mes' : 'Cantidad al mes'} dinero grande placeholder="0" value={cant} onChangeText={(v) => { ponCant(v); ponErr(''); }} />
      <Error texto={err} />
      <Dia etiqueta={t === 'i' ? 'Día en que cobras' : 'Día en que lo pagas'} valor={dia} onCambio={ponDia} />
      {t === 'g' ? <Categorias valor={cat} onCambio={ponCat} /> : null}
      {x ? (
        <Texto rosa suave>El cambio cuenta desde {nombreMes(desde)}. Los meses anteriores se quedan como estaban.</Texto>
      ) : (
        <View style={{ gap: 8 }}>
          <Etiqueta>Empieza a contar</Etiqueta>
          <Fila><Chip texto="Este mes" puesto={!ini} onPress={() => ponIni(0)} /><Chip texto="El mes que viene" puesto={!!ini} onPress={() => ponIni(1)} /></Fila>
        </View>
      )}
      {x && t === 'g' ? (
        <View>
          {x.hasta ? null : <Enlace rosa texto="Ya no lo pago" onPress={para} />}
          <Enlace rosa texto="Borrarlo también de los meses pasados" onPress={borra} />
        </View>
      ) : null}
    </Hoja>
  );
}

function EditaAhorro({ mes }: { mes: string }) {
  const { e, hoy, cambia, cierra } = useCuentas();
  const [cant, ponCant] = useState(() => paraCampo(resumen(e, mes, hoy).ahorro));
  const [err, ponErr] = useState('');
  const guarda = async () => {
    const c = lee(cant, true);
    if (c === null) return ponErr(CANTIDAD);
    if (await cambia((q) => ({ ...q, ajustes: { ...q.ajustes!, ahorro: c - netoAntes(q, mes) } }))) cierra();
  };
  return (
    <Hoja titulo="Cambiar ahorro" accion="Guardar" onAccion={guarda}>
      <Campo etiqueta={`Ahorrado antes de ${mesLargo(mes)}`} dinero grande keyboardType="numbers-and-punctuation" value={cant} onChangeText={(v) => { ponCant(v); ponErr(''); }} nota="Pon lo que tenías guardado justo antes de empezar ese mes. El total se recalcula solo." />
      <Error texto={err} />
    </Hoja>
  );
}

const s = StyleSheet.create({
  cab: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 },
  accion: { minHeight: 44, borderRadius: 22, paddingHorizontal: 20, justifyContent: 'center', backgroundColor: C.tintaRosa },
});
