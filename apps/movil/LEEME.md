# App de móvil (Google Play y App Store)

El mismo juego, empaquetado como app con **Capacitor 9**. Trae los 7 idiomas. Se gana con:

- **Anuncios de AdMob:** vídeos con recompensa e intersticiales en pausas naturales, con los mismos límites que en la
  web.
- **Compras de Google y Apple a través de RevenueCat:** packs de ropa, deportes, expansiones, Prestige, más ranuras y
  quitar anuncios. Nada da ventaja en el juego. En las tiendas de apps **no se puede usar Stripe**: las compras de
  contenido digital van obligatoriamente por Google Play y la App Store.

## Lo que necesitas (a tu nombre)

| Cuenta | Coste | Para qué |
|---|---|---|
| Google Play Console | 25 $ una vez | Publicar en Android |
| Apple Developer Program | 99 $ al año | Publicar en iPhone (hace falta un Mac con Xcode) |
| AdMob | Gratis | Anuncios (te dan un *App ID* y los *ad unit IDs*) |
| RevenueCat | Gratis hasta cierta facturación | Gestiona las compras de las dos tiendas |

## Pasos
1. **Herramientas:** Node 24 o superior. Para Android, Android Studio; para iPhone, un Mac con Xcode (versiones que
   pide Capacitor 9).
2. **Preparar el proyecto:** en esta carpeta, `npm install`; copia `config.ejemplo.js` como `config.js` y pon tus
   claves. Cambia `appId` en `capacitor.config.json` (p. ej. `com.indoorwall.delbarrio`).
3. **Montar y añadir plataformas:** `npm run web`, después `npx cap add android` y/o `npx cap add ios`.
4. **AdMob:**
   - **Android:** en `android/app/src/main/AndroidManifest.xml`, dentro de `<application>`, añade
     `<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="@string/admob_app_id" />`.
     En `strings.xml`, pon `<string name="admob_app_id">TU_APP_ID</string>`.
   - **iOS:** en `Info.plist`, `GADApplicationIdentifier` (tu App ID), `SKAdNetworkItems` (al menos
     `cstr6suwn9.skadnetwork`) y `NSUserTrackingUsageDescription`.
5. **Compras:**
   - Da de alta los productos de `productos.json` en Google Play Console y en App Store Connect, con el mismo id (sku).
   - En RevenueCat crea un *entitlement* por cada id de la columna `entitlements` (p. ej. `cosmetic.debut_pack`,
     `sport.tennis`, `ads.remove`) y asígnale su producto.
   - Crea una *offering* «default» con todos los paquetes.
   - El juego desbloquea según esos *entitlements* activos.
6. **Probar:** `npm run android` (o `npm run ios`) abre el proyecto nativo. Pruébalo en un móvil con los anuncios de
   prueba de Google y con cuentas de prueba de las tiendas.
7. **Publicar:** sube la app firmada a Play Console y a App Store Connect con capturas, descripción (ver
   `p2/portal/fichas/`), clasificación por edades y política de privacidad.

## Qué está probado y qué no
- **Probado aquí:** la versión web de la app (`dist/portales/app`) con AdMob y RevenueCat simulados. Comprueba que los
  vídeos solo dan la recompensa al terminar, que la tienda Premium lista, compra y restaura, y que lo comprado se
  desbloquea (`tests/portales.test.cjs`).
- **No probado aquí:** compilar para Android e iOS ni probar en un móvil, porque este entorno no tiene Android Studio
  ni Xcode. Los nombres de los complementos son los de su documentación (AdMob 9.0.0 para Capacitor 9). Al instalar,
  comprueba en su `.d.ts` que no han cambiado.
