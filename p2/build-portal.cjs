// Monta el juego para portales de juegos web (CrazyGames, GameDistribution, itch.io), en inglés o castellano.
//   node p2/build-portal.cjs --plataforma=crazygames [--lengua=multi|en|es] [--gd-id=XXXX]   (multi: inglés y castellano en un archivo)
//   node p2/build-portal.cjs --todas            → todas las plataformas, en inglés y castellano
// Sale en dist/portales/<plataforma>/index.html (o <plataforma>-<lengua> si es una sola) y un .zip listo para subir.
// Diferencias con el prototipo (p2/build.cjs):
//   - Sin comercio, cuenta ni nube: todo el contenido desbloqueado; sin Premium ni compras con dinero real.
//   - Anuncios del portal (p2/portal/portal.js) en lugar de los simulados.
//   - Textos traducidos con p2/i18n/<lengua>.json (el castellano sigue viviendo en el código).
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const T = require('./i18n/textos.cjs');
const SRC = path.join(__dirname, 'src'), ROOT = path.join(__dirname, '..');
const PLATAFORMAS = ['crazygames', 'gamedistribution', 'itch'];
const SDK_HEAD = { crazygames: '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>' };
const TITULO = { en: 'From the Block to the Boardroom', es: 'Del barrio al negocio' };

function diccionario(lengua) {
  if (lengua === 'es') return null;
  const dic = JSON.parse(fs.readFileSync(path.join(__dirname, 'i18n', `${lengua}.json`), 'utf8'));
  const re = path.join(__dirname, 'i18n', `${lengua}_regex.json`);
  if (fs.existsSync(re)) Object.assign(dic, JSON.parse(fs.readFileSync(re, 'utf8')));
  return dic;
}
// Ordinales en inglés: «${pos}º» → 1st, 2nd, 3rd…
const ORD = "P2.ord = n => { n = Math.round(n); const d = n % 100, u = n % 10; return n + (d >= 11 && d <= 13 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th'); };";
function ingles(src) {
  return src.replace(/\$\{([^{}]+)\}º/g, (_, e) => '${P2.ord(' + e + ')}')
    .replace(/(\d+)º/g, (_, n) => { const d = n % 100, u = n % 10; return n + (d >= 11 && d <= 13 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th'); })
    .replace(/'es-ES'/g, "'en-US'")
    .replace(/[¡¿]/g, '')
    .replace("'💶 150 €'", "'💶 €150'")
    .replace(/\$\{([^{}]+)\} €/g, (_, e) => '€${' + e + '}');   // «${x} €» pegado en el código → «€x»   // cifras sueltas sin texto (no las ve el extractor)   // en inglés no se abren exclamaciones ni preguntas
}

// El juego (JS) en una lengua: preámbulo del portal + módulos (traducidos) + ajustes de monetización
function juego(plataforma, lengua, opc, faltan) {
  const dic = diccionario(lengua);
  const modulos = T.archivos().map(f => {
    let src = fs.readFileSync(path.join(SRC, f), 'utf8');
    if (dic) src = ingles(T.traducir(f, src, dic, faltan));
    return `// ===== ${f} =====\n${src}`;
  }).join('\n');
  const portal = fs.readFileSync(path.join(__dirname, 'portal', 'portal.js'), 'utf8').replace('__PLATAFORMA__', plataforma).replace('__GD_ID__', opc.gdId || '');
  const pre = `globalThis.P2 = globalThis.P2 || {}; P2.LANG = '${lengua}'; ${ORD}\n${portal}`;
  // Monetización en portales: solo anuncios con recompensa del portal (itch.io: ninguno) e intersticiales en pausas naturales
  const post = `
P2.ofertaIapAhora = () => null;
if (P2.PORTAL.id === 'itch') P2.MONETIZATION.activa = false;
else { P2.MONETIZATION.interstitial.minutosEntre = 4; P2.MONETIZATION.interstitial.momentos = P2.MONETIZATION.interstitial.momentos.concat(['contrato', 'titular', 'empresa', 'patro', 'rentable']); }
// Pausa natural cada 6 semanas (el portal decide si hay anuncio y respeta su propia frecuencia)
(function () { const jugar = P2.jugarSemana; P2.jugarSemana = function (s, a, o) { const R = jugar.apply(this, arguments); try { if (R && P2.PORTAL.id !== 'itch' && s.semana % 6 === 0 && !s.pendiente) { const m = P2.monEstado(s); if (!m.intersticialPend) m.intersticialPend = 'pausa'; } const h = P2.HITOS.filter(x => s.hitos[x.id]).length; P2.PORTAL.progreso(100 * h / P2.HITOS.length); } catch (_) { /* */ } return R; }; })();
`;
  return `${pre}\n${modulos}\n${post}`;
}

// lengua: 'en', 'es' o 'multi' (las dos en un archivo: se elige por el navegador o por Ajustes; solo se ejecuta una)
function montar(plataforma, lengua = 'multi', opc = {}) {
  if (!PLATAFORMAS.includes(plataforma)) throw new Error(`Plataforma desconocida: ${plataforma}`);
  const faltan = [], lenguas = lengua === 'multi' ? ['en', 'es'] : [lengua];
  const js = lengua === 'multi'
    ? `var __L = (function () { try { var l = localStorage.getItem('dban_lang'); if (l === 'es' || l === 'en') return l; } catch (e) { /* */ } return /^es/i.test(navigator.language || '') ? 'es' : 'en'; })();
document.documentElement.lang = __L; document.title = __L === 'es' ? ${JSON.stringify(TITULO.es)} : ${JSON.stringify(TITULO.en)};
var __a = document.getElementById('arranque'); if (__a) __a.textContent = __L === 'es' ? 'Cargando…' : 'Loading…';
window.__JUEGO = {
${lenguas.map(l => `${l}: function () {\n${juego(plataforma, l, opc, faltan)}\n}`).join(',\n')}
};
window.__JUEGO[__L](); P2.IDIOMAS = ${JSON.stringify(lenguas)};`
    : juego(plataforma, lengua, opc, faltan);
  const css = fs.readFileSync(path.join(SRC, 'estilo.css'), 'utf8') + `
/* Portales: sin cuenta, Premium ni informe de pruebas */
body [data-act="cuenta"], body [data-act="tiendaTab"][data-v="premium"], body [data-act="vista"][data-v="premium"], body #informeTest, body .iapCard, body [data-act="carMas"], body [data-act="pmCuenta"], body .lab { display: none !important; }
body .tiendaTabs { grid-template-columns: repeat(2, 1fr); }
body { -webkit-user-select: none; user-select: none; } input, textarea { -webkit-user-select: text; user-select: text; }
`;
  const L1 = lengua === 'multi' ? 'en' : lengua;
  let html = fs.readFileSync(path.join(SRC, 'plantilla.html'), 'utf8')
    .replace(/<!--[\s\S]*?-->\n?/, '')
    .replace('<html lang="es">', `<html lang="${L1}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${TITULO[L1]}</title>`)
    .replace('<head>', `<head>\n${SDK_HEAD[plataforma] || ''}`)
    .replace('/*CSS*/', () => css)
    .replace('/*JS*/', () => js)
    .replace("P2.arrancar(); document.getElementById('main').dataset.ok = '1';",
      "P2.PORTAL.listo.then(function () { return P2.PORTAL.cargarDatos(function () { return Object.keys(localStorage).filter(function (k) { return /^del_barrio/.test(k); }).length ? [] : [P2.CFG.claveGuardado, P2.CFG.claveGuardado + '_partidas']; }); }).then(function () { P2.PORTAL.cargaFin(); P2.arrancar(); document.getElementById('main').dataset.ok = '1'; });");
  if (L1 === 'en') html = html.replace('Cargando…', 'Loading…').replace('El juego no ha podido arrancar: ', 'The game could not start: ');
  const nombre = lengua === 'multi' ? plataforma : `${plataforma}-${lengua}`;
  const dir = path.join(ROOT, 'dist', 'portales', nombre);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  const zip = path.join(ROOT, 'dist', 'portales', `${nombre}.zip`);
  fs.rmSync(zip, { force: true });
  try { execSync(`cd "${dir}" && zip -q -9 "${zip}" index.html`); } catch (_) { /* sin zip: queda la carpeta */ }
  console.log(`${path.relative(ROOT, dir)}/index.html: ${Math.round(html.length / 1024)} KB · ${lenguas.join('+')} · ${faltan.length} textos sin traducir`);
  return { dir, faltan };
}

if (require.main === module) {
  const a = Object.fromEntries(process.argv.slice(2).map(x => x.replace(/^--/, '').split('=')));
  if ('todas' in a) for (const p of PLATAFORMAS) montar(p, a.lengua || 'multi', { gdId: a['gd-id'] });
  else montar(a.plataforma || 'crazygames', a.lengua || 'multi', { gdId: a['gd-id'] });
}
module.exports = { montar, PLATAFORMAS };
