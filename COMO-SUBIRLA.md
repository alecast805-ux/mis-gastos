# Cómo subir Mis gastos a la App Store

No necesitas un Mac: la app se compila en los servidores de Expo. Sirve un ordenador con Windows, Mac o Linux.

## 1. Lo que necesitas antes
1. **Cuenta de desarrollador de Apple**: https://developer.apple.com/programs/enroll/ Cuesta 99 USD al año y Apple comprueba tu identidad.
2. **Cuenta gratuita de Expo**: https://expo.dev/signup
3. **Node.js**, versión LTS: https://nodejs.org

## 2. Compilar y enviar
Descomprime la carpeta, abre una terminal dentro de ella y escribe:

    npm install
    npm run subir

Te irá preguntando:
- tu usuario de Expo y si quieres crear el proyecto: sí;
- tu cuenta de Apple, para crear los certificados: acepta lo que propone;
- el nombre de la app en la tienda. Tiene que ser único: prueba con «Mis gastos: control diario» y, si está cogido, cámbialo un poco.

Si Apple dice que el identificador `com.misgastosdiario.app` no está disponible, cámbialo en `app.json` y repite. Después de la primera subida ya no se puede cambiar.

## 3. Probarla en tu iPhone
Instala **TestFlight** en el iPhone. Cuando Apple procese la app, aparecerá en https://appstoreconnect.apple.com, en la pestaña TestFlight. Añádete como probador interno e instálala.

Comprueba sobre todo que el teclado no tapa los campos, que el calendario de «Otro día» funciona y que los datos siguen ahí al cerrar y volver a abrir.

## 4. Rellenar la ficha
En App Store Connect, con los textos de `tienda/ficha.md`:
1. Sube las capturas de `tienda/capturas/`: `grande` para el iPhone de pantalla grande y `mediana` para el mediano.
2. Escribe tu correo en `tienda/privacidad.html`, publícala en internet y pega su dirección.
3. En «Privacidad de la app», elige que no se recopilan datos.
4. Para vender en la Unión Europea, Apple te pregunta si eres comerciante. Si dices que sí, tus datos de contacto se verán en la tienda.

## 5. Enviar a revisión
Elige la compilación que has probado, pega las notas para la revisión y pulsa «Enviar a revisión». La decisión la toma Apple. Si pide algún cambio, lo explica en App Store Connect.

## Para cambiar la app más adelante
- `npm run ver` la abre en el navegador.
- `npm run pruebas` comprueba los cálculos.
- Para publicar una versión nueva, sube el número de `version` en `app.json` y ejecuta `npm run subir`.
