// Monta el juego para plataformas (portales web, YouTube Playables, app de móvil, Steam) en varios idiomas.
//   node p2/build-portal.cjs --plataforma=crazygames [--lenguas=en,es,pt] [--gd-id=XXXX]
//   node p2/build-portal.cjs --todas            → todas las plataformas con todos los idiomas que estén completos
// Sale en dist/portales/<plataforma>/ (index.html + idioma_<lengua>.js, todo al mismo nivel: algunos portales no aceptan carpetas) y un .zip listo para subir.
// Cada idioma va en su propio archivo: el juego carga solo el que toca (el del navegador o el elegido en Ajustes).
// Diferencias con el prototipo (p2/build.cjs):
//   - Sin el comercio web (Stripe), cuenta ni nube. Portales web y YouTube: todo desbloqueado y anuncios del portal.
//     App de móvil: anuncios de AdMob y compras de Google/Apple (RevenueCat). Steam: de pago, sin anuncios, todo incluido.
//   - Textos traducidos con p2/i18n/<lengua>.json (el castellano sigue viviendo en el código).
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const T = require('./i18n/textos.cjs');
const SRC = path.join(__dirname, 'src'), ROOT = path.join(__dirname, '..'), I18N = path.join(__dirname, 'i18n');
const PLATAFORMAS = ['crazygames', 'gamedistribution', 'itch', 'youtube', 'app', 'steam'];
const SDK_HEAD = {
  crazygames: '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>',
  youtube: '<script src="https://www.youtube.com/game_api/v1"></script>',
};
// Idiomas: nombre en su propia lengua, título del juego (la misma marca en todos: debe coincidir con la ficha del portal) y formato
const IDIOMAS = {
  en: { n: 'English', titulo: 'Rookie to Tycoon: Pro Life', locale: 'en-US' },
  es: { n: 'Español', titulo: 'Rookie to Tycoon: Pro Life', locale: 'es-ES' },
  pt: { n: 'Português', titulo: 'Rookie to Tycoon: Pro Life', locale: 'pt-BR' },
  fr: { n: 'Français', titulo: 'Rookie to Tycoon: Pro Life', locale: 'fr-FR' },
  de: { n: 'Deutsch', titulo: 'Rookie to Tycoon: Pro Life', locale: 'de-DE' },
  tr: { n: 'Türkçe', titulo: 'Rookie to Tycoon: Pro Life', locale: 'tr-TR' },
  id: { n: 'Bahasa Indonesia', titulo: 'Rookie to Tycoon: Pro Life', locale: 'id-ID' },
};
const CARGANDO = { en: 'Loading…', es: 'Cargando…', pt: 'Carregando…', fr: 'Chargement…', de: 'Wird geladen…', tr: 'Yükleniyor…', id: 'Memuat…' };

// ---------- Diccionarios ----------
const leer = f => JSON.parse(fs.readFileSync(f, 'utf8'));
function diccionario(L) {
  if (L === 'es') return null;
  const f = path.join(I18N, `${L}.json`); if (!fs.existsSync(f)) return null;
  const dic = Object.assign({}, fs.existsSync(path.join(I18N, 'identidad.json')) ? leer(path.join(I18N, 'identidad.json')) : {}, leer(f));
  const P = fs.existsSync(path.join(I18N, 'parches.json')) ? leer(path.join(I18N, 'parches.json')) : {};   // arreglos puntuales por idioma
  for (const [k, v] of Object.entries(P)) if (v[L] != null) dic[k] = v[L];
  Object.assign(dic, expresiones(L, dic));
  return dic;
}
// Expresiones regulares que buscan texto: a mano (<lengua>_regex.json) o deducidas de las traducciones de lo que buscan
function expresiones(L, dic) {
  const manual = fs.existsSync(path.join(I18N, `${L}_regex.json`)) ? leer(path.join(I18N, `${L}_regex.json`)) : {};
  const out = Object.assign({}, manual), segs = T.extraer();
  const tr = k => { const v = dic[k]; return v == null ? null : String(v); };
  const escRe = x => x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  for (const s of segs.filter(x => x.tipo === 're')) {
    if (out[s.k]) continue;
    const raw = s.k.slice(3), m = raw.match(/^\/(.*)\/([a-z]*)$/), cuerpo = m[1], flags = m[2];
    // Casos con dígitos: « · semana \d+» y «^Jornada \d+:»
    if (/semana \\d/.test(cuerpo)) { const t = tr(' · semana '); if (t) out[s.k] = `/${escRe(t)}\\d+.*$/${flags}`; continue; }
    if (/Jornada \\d/.test(cuerpo)) { const t = tr('Jornada '); if (t) out[s.k] = `/^${escRe(t)}\\d+:/${flags}`; continue; }
    const re = new RegExp(cuerpo, flags), ancla = cuerpo.startsWith('^');
    const vals = Array.from(new Set(segs.filter(x => x.tipo !== 're' && !x.k.includes('@') && re.test(x.k)).map(x => tr(x.k)).filter(v => v && v.trim().length >= 3 && !/[\n\r]/.test(v)).map(v => v.trim())));
    if (vals.length) out[s.k] = `/${ancla ? '^' : ''}(?:${vals.map(escRe).join('|')})/${flags}`;
  }
  return out;
}
// Adaptaciones por idioma del código ya traducido
const ORD = {
  en: "n => { n = Math.round(n); const d = n % 100, u = n % 10; return n + (d >= 11 && d <= 13 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th'); }",
  fr: "n => n + (Math.round(n) === 1 ? 'er' : 'e')", de: "n => n + '.'", tr: "n => n + '.'", id: "n => 'ke-' + n", pt: "n => n + 'º'", es: "n => n + 'º'",
};
function adaptar(src, L) {
  if (L === 'es') return src;
  let x = src.replace(/'es-ES'/g, `'${IDIOMAS[L].locale}'`).replace(/[¡¿]/g, '');
  if (L !== 'pt') x = x.replace(/\$\{([^{}]+)\}º/g, (_, e) => '${P2.ord(' + e + ')}').replace(/(\d+)º/g, (_, n) => new Function('return ' + ORD[L])()(+n));
  if (L === 'de') x = x.replace(/\.toLowerCase\(\)(?!\.normalize)/g, '');   // en alemán los sustantivos van con mayúscula (los nombres insertados no se pasan a minúscula)
  if (L === 'en') x = x.replace("'💶 150 €'", "'💶 €150'").replace(/\$\{([^{}]+)\} €/g, (_, e) => '€${' + e + '}');
  return x;
}
// ¿Está el idioma completo? (nada sin traducir)
function lenguasDisponibles() {
  return Object.keys(IDIOMAS).filter(L => L === 'es' || fs.existsSync(path.join(I18N, `${L}.json`)));
}

// ---------- El juego (JS) en una lengua ----------
function juego(plataforma, L, opc, faltan) {
  const dic = diccionario(L);
  const modulos = T.archivos().map(f => {
    let src = fs.readFileSync(path.join(SRC, f), 'utf8');
    if (dic) src = adaptar(T.traducir(f, src, dic, faltan), L);
    return `// ===== ${f} =====\n${src}`;
  }).join('\n');
  const portal = fs.readFileSync(path.join(__dirname, 'portal', 'portal.js'), 'utf8').replace('__PLATAFORMA__', plataforma).replace('__GD_ID__', opc.gdId || '');
  const pre = `globalThis.P2 = globalThis.P2 || {}; P2.LANG = '${L}'; P2.MODO_VISUAL = ${['crazygames', 'gamedistribution', 'youtube', 'itch'].includes(plataforma)}; P2.ord = ${ORD[L] || ORD.es};\n${portal}`;
  const post = `
P2.ofertaIapAhora = () => null;
if (P2.PORTAL.sinAnuncios) P2.MONETIZATION.activa = false;
else { P2.MONETIZATION.interstitial.minutosEntre = 4; P2.MONETIZATION.interstitial.momentos = P2.MONETIZATION.interstitial.momentos.concat(['contrato', 'titular', 'empresa', 'patro', 'rentable']); }
// Pausa natural cada 6 semanas (la plataforma decide si hay anuncio y respeta su propia frecuencia)
(function () { const jugar = P2.jugarSemana; P2.jugarSemana = function (s, a, o) { const R = jugar.apply(this, arguments); try { if (R && !P2.PORTAL.sinAnuncios && s.semana % 6 === 0 && !s.pendiente) { const m = P2.monEstado(s); if (!m.intersticialPend) m.intersticialPend = 'pausa'; } const h = P2.HITOS.filter(x => s.hitos[x.id]).length; P2.PORTAL.progreso(100 * h / P2.HITOS.length); } catch (_) { /* */ } return R; }; })();
if (P2.PORTAL.alCargarModulos) P2.PORTAL.alCargarModulos();
`;
  return `${pre}\n${modulos}\n${post}`;
}

// ---------- Montaje ----------
function montar(plataforma, opc = {}) {
  if (!PLATAFORMAS.includes(plataforma)) throw new Error(`Plataforma desconocida: ${plataforma}`);
  const lenguas = (opc.lenguas || lenguasDisponibles()).filter(L => IDIOMAS[L]), faltan = {};
  const dir = path.join(ROOT, 'dist', 'portales', plataforma);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  for (const L of lenguas) {
    faltan[L] = [];
    fs.writeFileSync(path.join(dir, `idioma_${L}.js`), `window.__JUEGO = function () {\n${juego(plataforma, L, opc, faltan[L])}\n};\n`);
  }
  const idiomas = lenguas.map(L => ({ id: L, n: IDIOMAS[L].n, titulo: IDIOMAS[L].titulo }));
  // Cargador: elige idioma (Ajustes > plataforma > navegador > inglés), carga su archivo y arranca
  const cargador = `
var __IDIOMAS = ${JSON.stringify(idiomas)}, __CARGANDO = ${JSON.stringify(CARGANDO)};
function __elegir(pref) { var ok = function (l) { return __IDIOMAS.some(function (x) { return x.id === l; }); };
  try { var g = localStorage.getItem('dban_lang'); if (ok(g)) return g; } catch (e) { /* */ }
  var c = String(pref || navigator.language || 'en').slice(0, 2).toLowerCase(); return ok(c) ? c : (ok('en') ? 'en' : __IDIOMAS[0].id); }
function __arrancar(L) {
  var I = __IDIOMAS.filter(function (x) { return x.id === L; })[0]; document.documentElement.lang = L; document.title = I.titulo;
  var a = document.getElementById('arranque'); if (a) a.textContent = I.titulo + ' · ' + (__CARGANDO[L] || 'Loading…');
  var arranca = function () { window.__JUEGO(); P2.IDIOMAS = __IDIOMAS;
    P2.PORTAL.listo.then(function () { return P2.PORTAL.cargarDatos(function () { var c = P2.CFG.claveGuardado, l = [c, c + '_partidas', c + '_papelera']; for (var i = 1; i < 10; i++) l.push(c + '_r' + i); return l; });   /* siempre se lee la copia del portal; solo rellena lo que falta en este navegador */ })
      .then(function () { P2.PORTAL.cargaFin(); P2.arrancar(); document.getElementById('main').dataset.ok = '1'; if (P2.PORTAL.jugable) P2.PORTAL.jugable(); }); };
  // Versión de un solo archivo: los idiomas ya vienen dentro; si no, se descarga el suyo
  if (window.__JUEGOS && window.__JUEGOS[L]) { window.__JUEGO = window.__JUEGOS[L]; arranca(); return; }
  var s = document.createElement('script'); s.src = 'idioma_' + L + '.js'; s.onload = arranca;
  document.body.appendChild(s);
}
(function () { var yt = window.ytgame && window.ytgame.system && window.ytgame.system.getLanguage;
  if (yt) { try { window.ytgame.game.firstFrameReady(); } catch (e) { /* */ } window.ytgame.system.getLanguage().then(function (l) { __arrancar(__elegir(l)); }, function () { __arrancar(__elegir()); }); }
  else __arrancar(__elegir()); })();`;
  const css = fs.readFileSync(path.join(SRC, 'estilo.css'), 'utf8') + `
/* Plataformas: sin cuenta web, ni Premium web, ni informe de pruebas (la app tiene su propia tienda Premium) */
body [data-act="cuenta"], body [data-act="tiendaTab"][data-v="premium"], body [data-act="vista"][data-v="premium"], body #informeTest, body .iapCard, body [data-act="carMas"], body [data-act="pmCuenta"], body .lab { display: none !important; }
body.conTienda [data-act="tiendaTab"][data-v="premium"] { display: block !important; }
body .tiendaTabs { grid-template-columns: repeat(2, 1fr); } body.conTienda .tiendaTabs { grid-template-columns: repeat(3, 1fr); }
body { -webkit-user-select: none; user-select: none; } input, textarea { -webkit-user-select: text; user-select: text; }
.idiomas { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 6px 0; } .idiomas button { font: inherit; font-weight: 800; padding: 8px; border-radius: 12px; border: 2px solid var(--line); background: #fff; } .idiomas button.sel { border-color: #5f35c9; background: #f1ecff; }
`;
  const L0 = lenguas.includes('en') ? 'en' : lenguas[0];
  const html = fs.readFileSync(path.join(SRC, 'plantilla.html'), 'utf8')
    .replace(/<!--[\s\S]*?-->\n?/, '')
    .replace('<html lang="es">', `<html lang="${L0}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${IDIOMAS[L0].titulo}</title>`)
    .replace('<head>', `<head>\n${SDK_HEAD[plataforma] || ''}`)
    .replace('/*CSS*/', () => css)
    .replace('Cargando…', CARGANDO[L0])
    .replace('El juego no ha podido arrancar: ', 'The game could not start: ')
    .replace("P2.arrancar(); document.getElementById('main').dataset.ok = '1';", '')
    .replace('/*JS*/', () => cargador);
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  // Además, todo en un solo index.html (para subidas que no admiten varios archivos)
  const dirUno = path.join(ROOT, 'dist', 'portales', 'un_archivo', plataforma); fs.rmSync(dirUno, { recursive: true, force: true }); fs.mkdirSync(dirUno, { recursive: true });
  const incrustados = lenguas.map(L => `<script>window.__JUEGOS = window.__JUEGOS || {}; window.__JUEGOS[${JSON.stringify(L)}] = ` +
    fs.readFileSync(path.join(dir, `idioma_${L}.js`), 'utf8').replace(/^window\.__JUEGO = /, '').replace(/<\/script/gi, '<\\/script') + `</script>`).join('\n');
  fs.writeFileSync(path.join(dirUno, 'index.html'), html.replace('</head>', () => `${incrustados}\n</head>`));
  const zip = path.join(ROOT, 'dist', 'portales', `${plataforma}.zip`);
  fs.rmSync(zip, { force: true });
  try { execSync(`cd "${dir}" && zip -q -9 "${zip}" index.html idioma_*.js`); } catch (_) { /* sin zip: queda la carpeta */ }
  const kb = f => Math.round(fs.statSync(f).size / 1024);
  console.log(`${path.relative(ROOT, dir)}: index ${kb(path.join(dir, 'index.html'))} KB + ${lenguas.length} idiomas (${lenguas.map(L => `${L} ${kb(path.join(dir, 'idioma_' + L + '.js'))} KB${faltan[L].length ? `, ${faltan[L].length} sin traducir` : ''}`).join(' · ')})${fs.existsSync(zip) ? ` · zip ${kb(zip)} KB` : ''} · un archivo ${kb(path.join(ROOT, 'dist', 'portales', 'un_archivo', plataforma, 'index.html'))} KB`);
  return { dir, faltan, lenguas };
}

if (require.main === module) {
  const a = Object.fromEntries(process.argv.slice(2).map(x => x.replace(/^--/, '').split('=')));
  const opc = { gdId: a['gd-id'], lenguas: a.lenguas ? a.lenguas.split(',') : null };
  if ('todas' in a) for (const p of PLATAFORMAS) montar(p, opc);
  else montar(a.plataforma || 'crazygames', opc);
}
module.exports = { montar, PLATAFORMAS, IDIOMAS, diccionario, expresiones };
