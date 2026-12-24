import React from 'react';
import { Platform } from 'react-native';
import { Texto } from './ui';

// El mismo texto está en tienda/privacidad.html, que es la página que pide Apple.
export const Privacidad = () => (
  <>
    <Texto rosa>Mis gastos no recopila ningún dato tuyo. No tiene cuentas de usuario, publicidad ni herramientas de análisis, y no se conecta a internet ni a tu banco.</Texto>
    <Texto rosa>Todo lo que apuntas (ahorro, ingresos y gastos) se guarda solo en tu iPhone. Nadie más puede verlo, tampoco quien ha hecho la app.</Texto>
    <Texto rosa>
      {Platform.OS === 'web'
        ? 'No hay copia de seguridad: si quitas la app de la pantalla de inicio, tus cuentas se borran.'
        : 'Si tienes activada la copia de seguridad del iPhone en iCloud o en un ordenador, tus cuentas se incluyen en ella. Esa copia la gestiona Apple con tu cuenta.'}
    </Texto>
    <Texto rosa>Para borrar tus datos, usa «Borrar todo y empezar de cero» en la pestaña Fijos o elimina la app.</Texto>
  </>
);
