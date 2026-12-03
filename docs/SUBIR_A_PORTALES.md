# Subir «From the Block to the Boardroom» a los portales

Los paquetes salen de `node p2/build-portal.cjs --todas` y quedan en `dist/portales/`.

**Idiomas:** cada paquete lleva **inglés y castellano**. Empieza en castellano si el navegador está en español y en
inglés en los demás casos. En Ajustes hay un botón para cambiar de idioma; la partida se conserva y la elección se
recuerda.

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

Además, como mucho 6 vídeos por sesión, nunca en mitad de una decisión (salvo la rebaja, que es para esa factura) y
siempre con alternativa sin vídeo.

| Plataforma | Paquete | Cómo ganas | Exclusividad |
|---|---|---|---|
| **CrazyGames** | `crazygames.zip` | Su parte de los anuncios (vídeos con recompensa e intersticiales) | No lo dicen sus páginas de requisitos (revísalo en el contrato) |
| **GameDistribution** | `gamedistribution.zip` (necesita tu *Game ID*) | Anuncios; reparten el juego a cientos de webs | No lo dicen sus páginas (revísalo en el contrato) |
| **itch.io** | `itch.zip` | Donaciones («paga lo que quieras») | No |
| ~~Poki~~ | — | 50 % de los ingresos | **Sí, exclusividad web** → incompatible con publicar en los otros |

Portadas, vídeos y textos: `p2/portal/fichas/` (portadas 1920×1080, 800×1200 y 800×800; portada de itch 630×500; vídeos de
muestra; `FICHA_EN.md` con título, descripción, controles y etiquetas).

---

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
- Inglés obligatorio (y castellano incluido).
- Ocupa menos de 1 MB.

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

---

## Lo que no puedo hacer yo
Crear las cuentas, aceptar sus contratos y poner tus datos fiscales y bancarios. Todo eso va a tu nombre.

Si quieres, la subida en sí la puedo hacer contigo:
- Tú abres la sesión en el portal.
- Yo te digo campo a campo qué poner.
- O, si conectas tu ordenador a esta sesión, lo relleno yo en tu navegador.
