# Versión de escritorio para Steam

En Steam **no se permiten los juegos que viven de anuncios**, así que esta versión es **de pago**: sin anuncios, con
todo el contenido incluido (6 deportes, expansiones, Prestige, packs de ropa) y con **logros de Steam**.

## Lo que necesitas (a tu nombre)
- **Cuenta de Steamworks:** pago de **100 $ por juego** (Steam Direct). Se recupera a partir de 1.000 $ de ingresos.
  Antes del lanzamiento hay unos 21 días de espera, una página «Próximamente» al menos 2 semanas y una revisión de
  1–5 días. El papeleo de identidad y banco tarda 15–30 días.
- El **App ID** que te dé Steam: ponlo en un archivo `steam_appid.txt` en esta carpeta, solo con el número.

## Pasos
1. Usa Node 24 o superior. En esta carpeta: `npm install`, y después `npm start` para probar la ventana.
2. **Logros:** crea en Steamworks un logro por cada línea de `logros.txt`, con el mismo nombre de API
   (`HITO_PRUEBA`, `HITO_CONTRATO`…). El juego los activa al conseguir cada hito.
3. `npm run dist` crea la carpeta del juego para Windows, Mac o Linux, según el sistema donde lo ejecutes.
4. Copia en esa carpeta los archivos de `sdk/redistributable_bin` del SDK de Steamworks que pide `steamworks.js`, y
   súbela con SteamPipe.
5. **Precio orientativo:** 4,99–6,99 €. Para la página de la tienda usa las portadas y las capturas de
   `p2/portal/fichas/`, adaptadas a los tamaños de Steam.

## Qué está probado y qué no
- **Probado aquí:** la versión web de Steam (`dist/portales/steam`) con un Steam simulado. Comprueba que no hay
  anuncios, que todo está desbloqueado y que cada hito activa su logro (`tests/portales.test.cjs`).
- **No probado aquí:** la ventana de Electron, la conexión real con Steam y los instaladores, porque necesitan Steam y
  descargar Electron. La API de `steamworks.js` (`init`, `achievement.activate`) es la de su documentación; comprueba
  la versión que instales.
