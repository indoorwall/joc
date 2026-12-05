# Publicar «Rookie to Tycoon: Pro Life» en cada plataforma

Los paquetes salen de `node p2/build-portal.cjs --todas` y quedan en `dist/portales/`.

**Idiomas:** cada paquete lleva 7: inglés, castellano, portugués (Brasil), francés, alemán, turco e indonesio.
Empieza en el idioma del jugador (en YouTube, el de YouTube; si no está, en inglés). En Ajustes hay un botón por idioma;
al cambiar, la partida se conserva y la elección se recuerda.

**Vídeos con recompensa (siempre opcionales y con límite):**
| Vídeo | Recompensa | Límite |
|---|---|---|
| Vida extra | Repetir un momento clave | 1 cada 4 semanas, 3 por temporada |
| Cupón | −10 % en un objeto de la Tienda | 1 cada 4 semanas |
| Oferta especial | Un objeto con descuento | 1 cada 6 semanas |
| Energía | +10 cuando vas justo | 1 cada 8 semanas |
| Cosmético de temporada | Gafas edición temporada | 1 por temporada |
| **Prima doble** | Tu patrocinador duplica la prima de una victoria (máx. 300 €) | 1 cada 3 semanas |
| **Rebaja** | Pagas la mitad de un imprevisto | 1 cada 8 semanas |
| **Campaña del negocio** | +25 % del beneficio de la semana (máx. 400 €) | 1 cada 4 semanas |
| **×2 lo ganado fuera** | Duplica lo que ganaste mientras no jugabas (máx. 8 h) | 1 por vuelta |
| **×2 regalo del día** | Duplica el regalo diario | 1 al día |
| **Caja sorpresa** | Una prenda de la Tienda gratis | 1 cada 6 semanas |
| **Consejo del agente** | Te dice qué oferta te conviene más y por qué | Con ofertas sobre la mesa |

Además, como mucho 6 vídeos por sesión, nunca en mitad de una decisión (salvo la rebaja, que es para esa factura) y
siempre con alternativa sin vídeo.

| Plataforma | Paquete | Cómo ganas | Coste | Exclusividad |
|---|---|---|---|---|
| **CrazyGames** | `crazygames.zip` | Su parte de los anuncios | Gratis | No lo dicen sus páginas de requisitos (revísalo en el contrato) |
| **GameDistribution** | `gamedistribution.zip` (necesita tu *Game ID*) | Anuncios en cientos de webs | Gratis | No lo dicen sus páginas (revísalo en el contrato) |
| **YouTube Playables** | `youtube.zip` | Anuncios de YouTube | Gratis; hay que pedir acceso | Revísalo en sus condiciones |
| **Google Play / App Store** | `apps/movil/` (usa `app`) | AdMob + compras de Google/Apple (RevenueCat) | 25 $ una vez / 99 $ al año | No |
| **Steam** | `apps/escritorio/` (usa `steam`) | Venta del juego (sin anuncios) | 100 $ por juego (Steam Direct) | No |
| **itch.io** | `itch.zip` | Donaciones | Gratis | No |
| ~~Poki~~ | — | 50 % de los ingresos | — | **Sí, exclusividad web** → incompatible con publicar en los otros |

**Orden recomendado:** CrazyGames → GameDistribution → YouTube Playables (mientras esperas el acceso) → app de
Android → iPhone → Steam (cuando tengas datos de que gusta).

Portadas, vídeos y textos: `p2/portal/fichas/` (portadas 1920×1080, 800×1200 y 800×800; portada de itch 630×500; vídeos de
muestra; `FICHA_EN.md` con título, descripción, controles y etiquetas).

---

## Dos versiones del mismo juego
Es un solo juego con dos modos. Se cambia en **Ajustes → 📖 Más detalle**, y cada persona puede elegir el suyo.

| Modo | Dónde sale por defecto | Qué cambia |
|---|---|---|
| **Visual** | CrazyGames, GameDistribution, YouTube, itch.io | Menos letra: cada opción muestra icono, nombre y cifras; los detalles quedan a un toque. |
| **Completo** | App (Google Play / App Store), Steam, prototipo | Todo el detalle de cada opción. |

En los dos modos:
- **Sonido y música**, creados en el propio navegador (no hay archivos de audio ni música con derechos de terceros).
  Se apagan en *Ajustes → 🔊 Sonido / 🎵 Música*.
- Se silencian solos durante los anuncios, con la pestaña oculta y cuando el portal lo pide:
  - CrazyGames: «silenciar audio»;
  - YouTube: audio desactivado o juego en pausa.
- Movimiento: monedas que saltan al cobrar, opciones y cambios que entran escalonados, y pequeñas vibraciones
  en el móvil. Si el sistema pide reducir el movimiento, todo esto se quita.

## 1. CrazyGames (empieza por aquí)
**Cuenta:** https://developer.crazygames.com → regístrate como desarrollador.
**Antes de subir:** en *Account → Billing* rellena tus datos de cobro (pagan con Tipalti; mensual a partir de
100 €, a 60 días como máximo, normalmente hacia el día 10 del mes siguiente).

1. *Submit a game* → «HTML5».
2. Sube `dist/portales/crazygames.zip`.
3. Orientación: **Portrait** (vertical). Plataformas: móvil y ordenador.
4. Marca la opción de **guardado del progreso** (*Data module / Progress save*). El juego guarda con su sistema:
   si no la marcas, el guardado en su nube no funciona (en el navegador sí).
5. Portadas: `cover_1920x1080.png`, `cover_800x1200.png`, `cover_800x800.png`.
6. Vídeos de muestra: `preview_landscape.mp4` y `preview_portrait.mp4` (15–20 s, sin sonido).
   En *Game options* marca que el juego **respeta «mute audio»**: ahora lo cumple.
7. Textos: copia de `FICHA_EN.md` (descripción, controles, etiquetas). Si te deja añadir idiomas, marca también
   **Spanish** y usa `FICHA_ES.md`.
8. Envía. Primero entra en **Basic Launch** (1–3 semanas, sin anuncios ni ingresos, mide si gusta: 500 partidas
   y 7 días). Si va bien, pasa a **Full Launch**: se activan los anuncios y empiezas a cobrar.

Lo que el juego ya cumple:
- Entra a jugar sin pantallas previas.
- Usa sus anuncios con su SDK v3: vídeo con recompensa solo si se ve entero; intersticial solo en pausas
  naturales, como mucho 1 cada 3 minutos.
- Funciona con bloqueador de anuncios.
- Sin enlaces externos, pagos ni cuentas.
- Inglés obligatorio, y 6 idiomas más.
- Descarga unos 1,1 MB: la página y un solo idioma.

## 2. GameDistribution
**Cuenta:** https://developer.gamedistribution.com → regístrate y rellena los datos de pago (cobro desde 50 €,
según su FAQ).

1. Crea el juego en el panel (*Add game* / *Upload*) y **copia el Game ID** que te dan.
2. Pásame ese ID. Monto el paquete con él: `node p2/build-portal.cjs --plataforma=gamedistribution --gd-id=TU_ID`.
3. Sube `dist/portales/gamedistribution.zip`.
4. Activa los **anuncios con recompensa** (*rewarded ads*) en la ficha del juego.
5. Ábrelo en su vista de prueba y **mira el anuncio de prueba entero una vez** (lo piden para aprobarlo).
6. Revisión: de unos días a 2 semanas.

## 3. itch.io (escaparate gratis)
**Cuenta:** https://itch.io → *Upload new project* (https://itch.io/game/new).
1. *Kind of project*: **HTML**.
2. Sube `dist/portales/itch.zip` y marca *This file will be played in the browser*.
3. Tamaño de la ventana: 420 × 860. Marca **Mobile friendly** (orientación vertical) y *Fullscreen button*.
4. Precio: **$0 or donate** (en HTML solo se aceptan donaciones).
5. Portada: `itch_cover_630x500.png`. Capturas: 3–5 de `p2/portal/fichas/capturas/`.
6. Visibilidad: *Public*.

## 4. YouTube Playables
Es un programa con acceso limitado: primero hay que **pedir entrar** con el formulario de interés de YouTube
Playables (enlazado desde https://developers.google.com/youtube/gaming/playables). Cuando te acepten:
1. Sube `dist/portales/youtube.zip` en su panel de *Playables*.
2. El juego ya usa su SDK: avisa del primer fotograma y de cuándo se puede jugar, guarda la partida en su nube,
   coge el idioma de YouTube, se pausa cuando YouTube lo pide y usa sus vídeos con recompensa e intersticiales.
3. Ellos revisan el juego antes de publicarlo. No he podido probarlo en YouTube: está probado con su SDK simulado.

## 5. App para Google Play y App Store
Guía paso a paso en [`apps/movil/LEEME.md`](../apps/movil/LEEME.md). En resumen:
- Cuentas: Google Play Console (25 $), Apple Developer (99 $/año, hace falta un Mac), AdMob y RevenueCat.
- Lo pagado va por Google y Apple (en las apps no se puede usar Stripe para contenido digital).
- Mientras no digas «ACTIVAR PRODUCCIÓN», solo se configuran anuncios de prueba y compras de prueba (*sandbox*).

## 6. Steam
Guía en [`apps/escritorio/LEEME.md`](../apps/escritorio/LEEME.md). En resumen:
- Steam Direct: 100 $ por juego (se recuperan a partir de 1.000 $ de ventas).
- Steam no permite juegos que vivan de anuncios. Por eso la versión de Steam es **de pago (4,99–6,99 €), sin
  anuncios y con todo desbloqueado**, con logros de Steam (`apps/escritorio/logros.txt`).

---

## Lo que no puedo hacer yo
Crear las cuentas, aceptar sus contratos y poner tus datos fiscales y bancarios. Todo eso va a tu nombre.

Si quieres, la subida en sí la puedo hacer contigo:
- Tú abres la sesión en el portal.
- Yo te digo campo a campo qué poner.
- O, si conectas tu ordenador a esta sesión, lo relleno yo en tu navegador.
