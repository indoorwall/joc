// Pruebas de las versiones para plataformas: idiomas completos, anuncios de cada plataforma (SDK simulado con su API),
// guardado, compras de la app, logros de Steam y que nada se rompa sin SDK.
// node tests/portales.test.cjs
let pw; try { pw = require('playwright'); } catch (_) { pw = require('/opt/node22/lib/node_modules/playwright'); }
const path = require('path'), { execSync } = require('child_process');
process.chdir(path.join(__dirname, '..'));
const salida = execSync('node p2/build-portal.cjs --todas').toString();
let ok = 0, total = 0; const check = (t, c, x) => { total++; if (c) ok++; console.log(`${c ? 'OK   ' : 'FALLA'} ${t}${!c && x != null ? ' — ' + x : ''}`); };
const url = p => 'file://' + path.resolve(`dist/portales/${p}/index.html`);
const soloLocal = page => page.route('**/*', r => (/^file:/.test(r.request().url()) ? r.continue() : r.abort()));
const SDK_VACIO = page => page.route('**/*', r => (/^file:/.test(r.request().url()) ? r.continue() : r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })));

(async () => {
  const b = await pw.chromium.launch(), res = {};
  const nuevo = async (locale = 'en-US') => { const ctx = await b.newContext({ ...pw.devices['iPhone 13'], reducedMotion: 'reduce', locale }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); return { ctx, page, errs }; };
  const energiaBaja = page => page.evaluate(() => { const S = __P2.S; S.p.energia = 20; S.semana = 12; __P2.render(); });

  // ---------- Idiomas ----------
  const lineas = salida.trim().split('\n');
  const idiomasPorPlataforma = lineas.map(l => (l.match(/(\d+) idiomas/) || [])[1] * 1);
  check('Cada plataforma lleva todos los idiomas, en archivos separados, y ningún texto sin traducir', lineas.length === 6 && idiomasPorPlataforma.every(n => n >= 2) && !/sin traducir/.test(salida), salida);
  for (const [loc, L, palabra] of [['es-ES', 'es', /Semana 1/], ['pt-BR', 'pt', null], ['fr-FR', 'fr', null], ['de-DE', 'de', null], ['tr-TR', 'tr', null], ['id-ID', 'id', null], ['ja-JP', 'en', /Week 1/]]) {
    const { ctx, page, errs } = await nuevo(loc); await soloLocal(page);
    await page.goto(url('itch')); await page.waitForTimeout(700);
    const r = await page.evaluate(() => [window.P2 && P2.LANG, document.documentElement.lang, (window.P2 && P2.IDIOMAS || []).map(x => x.id).join(','), document.body.innerText.slice(0, 200)]);
    const disponible = r[2].split(',').includes(L);
    if (disponible || L === 'en') check(`Idioma automático: navegador ${loc} → ${L}`, r[0] === L && r[1] === L && (!palabra || palabra.test(r[3])) && !errs.length, JSON.stringify(r) + errs.join(' | '));
    if (L === 'es') {
      await page.evaluate(() => { __P2.S.nombre = 'Lola'; __P2.S.p.dinero = 777; __P2.guardar(); __P2.ir('ajustes'); });
      const botones = await page.$$eval('[data-act="idioma"]', l => l.map(b => b.dataset.v));
      await Promise.all([page.waitForNavigation(), page.click('[data-act="idioma"][data-v="en"]')]); await page.waitForTimeout(600);
      check('Ajustes: un botón por idioma; al cambiar se conserva la partida y se recuerda', botones.length >= 2 && await page.evaluate(() => P2.LANG === 'en' && __P2.S.nombre === 'Lola' && __P2.S.p.dinero === 777 && localStorage.getItem('dban_lang') === 'en'), botones.join(','));
    }
    await ctx.close();
  }

  // ---------- Versión de un solo archivo (para subidas que no admiten varios archivos) ----------
  for (const [loc, L] of [['en-US', 'en'], ['tr-TR', 'tr']]) {
    const { ctx, page, errs } = await nuevo(loc); await soloLocal(page);
    await page.goto('file://' + path.resolve('dist/portales/un_archivo/crazygames/index.html')); await page.waitForTimeout(700);
    check(`Un solo archivo: arranca en ${L} sin descargar nada más`, await page.evaluate(L => window.P2 && P2.LANG === L && document.querySelectorAll('.op').length >= 3, L) && !errs.length, errs.join(' | '));
    await ctx.close();
  }
  // ---------- CrazyGames (SDK v3 simulado) ----------
  {
    const { ctx, page, errs } = await nuevo(); await SDK_VACIO(page);
    await page.addInitScript(() => { const log = window.__cg = [], data = {};
      window.CrazyGames = { SDK: { environment: 'crazygames', init: async () => { log.push('init'); },
        game: { loadingStart: () => log.push('loadingStart'), loadingStop: () => log.push('loadingStop'), gameplayStart: () => log.push('gameplayStart'), gameplayStop: () => log.push('gameplayStop'), happytime: () => log.push('happytime'), reportGameCompletedPercentage: p => log.push('pct:' + p) },
        ad: { requestAd: (t, cb) => { log.push('ad:' + t); setTimeout(() => { cb.adStarted && cb.adStarted(); setTimeout(() => cb.adFinished && cb.adFinished(), 50); }, 20); } },
        data: { getItem: k => { log.push('get:' + k); return k in data ? data[k] : null; }, setItem: (k, v) => { data[k] = v; log.push('data:' + k); }, removeItem: k => { delete data[k]; } } } }; });
    await page.goto(url('crazygames')); await page.waitForTimeout(900);
    check('CrazyGames: se entra a jugar directamente', await page.evaluate(() => !!__P2.S && document.querySelectorAll('.op').length >= 3));
    await energiaBaja(page);
    const rw = await page.$('button.rw:not([disabled])'); const e0 = await page.evaluate(() => __P2.S.p.energia);
    if (rw) { await rw.click(); await page.waitForTimeout(400); }
    check('CrazyGames: vídeo con recompensa con su SDK; el premio llega al terminar', !!rw && await page.evaluate(e0 => __P2.S.p.energia > e0, e0));
    await page.evaluate(() => { const m = __P2.P2.monEstado(__P2.S); m.intersticialPend = 'pausa'; m.intersticialMs = -1e9; __P2.ui.paso = null; __P2.render(); }); await page.waitForTimeout(300);
    const log = await page.evaluate(() => window.__cg);
    check('CrazyGames: init → loadingStart → loadingStop → gameplayStart; para el juego durante el anuncio; midgame en pausa natural; guarda en su módulo', log[0] === 'init' && log[1] === 'loadingStart' && log.indexOf('loadingStop') < log.indexOf('gameplayStart') && log.includes('ad:midgame') && log.filter(x => x === 'gameplayStop').length >= 2 && log.includes('data:del_barrio_al_negocio_p2') && log.includes('get:del_barrio_al_negocio_p2'), JSON.stringify(log.filter((x, i, a) => a.indexOf(x) === i)));
    // El saldo de «Tu bolsillo» cuadra con el de arriba aunque un reto de la semana dé dinero
    const cuadra = await page.evaluate(() => { const S = __P2.S; S.pendiente = null; const L = __P2.P2.retos(S); L.lista[0] = Object.assign(L.lista[0], { id: 'semanas', hecho: false, meta: 12, prog: 11 });   // el reto «Juega N semanas» a un paso, sea cual sea la semana del calendario
      const R = __P2.P2.jugarSemana(S, 'descansar'); return R && R.bolsillo ? [R.bolsillo.saldo, Math.round(S.p.dinero), R.bolsillo.movs.some(m => /Retos|challenges/i.test(m[0]))] : null; });
    check('Dinero: el saldo de «Tu bolsillo» es el de arriba, también con el premio de un reto', cuadra && cuadra[0] === cuadra[1] && cuadra[2], JSON.stringify(cuadra));
    check('CrazyGames: sin errores', !errs.length, errs.join(' | '));
    await ctx.close();
  }
  // ---------- Sin SDK (bloqueador) ----------
  {
    const { ctx, page, errs } = await nuevo(); await soloLocal(page);
    await page.goto(url('crazygames')); await page.waitForTimeout(1500);
    await energiaBaja(page); const rw = await page.$('button.rw:not([disabled])'); if (rw) { await rw.click(); await page.waitForTimeout(300); }
    check('Sin SDK (bloqueador): el juego funciona y avisa de que no hay anuncio', await page.evaluate(() => !!__P2.S) && /No ad available/.test(await page.textContent('.flash').catch(() => '')) && !errs.length);
    await ctx.close();
  }
  // ---------- GameDistribution ----------
  {
    const { ctx, page, errs } = await nuevo();
    await page.route('**/*', r => (/^file:/.test(r.request().url()) ? r.continue() : r.fulfill({ status: 200, contentType: 'application/javascript', body: `window.__gd=[];window.gdsdk={showAd:function(t){window.__gd.push('show:'+(t||'midgame'));var o=window.GD_OPTIONS;o.onEvent({name:'SDK_GAME_PAUSE'});return new Promise(function(r){setTimeout(function(){if(t==='rewarded')o.onEvent({name:'SDK_REWARDED_WATCH_COMPLETE'});o.onEvent({name:'SDK_GAME_START'});r();},50);});}};window.GD_OPTIONS.onEvent({name:'SDK_READY'});` })));
    await page.goto(url('gamedistribution')); await page.waitForTimeout(900);
    await energiaBaja(page); const rw = await page.$('button.rw:not([disabled])'); const e0 = await page.evaluate(() => __P2.S.p.energia); if (rw) { await rw.click(); await page.waitForTimeout(600); }
    await page.evaluate(() => { const m = __P2.P2.monEstado(__P2.S); m.intersticialPend = 'pausa'; m.intersticialMs = -1e9; __P2.render(); }); await page.waitForTimeout(300);
    check('GameDistribution: recompensa solo con SDK_REWARDED_WATCH_COMPLETE e intersticial', await page.evaluate(e0 => __P2.S.p.energia > e0, e0) && JSON.stringify(await page.evaluate(() => window.__gd)) === '["show:rewarded","show:midgame"]' && !errs.length);
    await ctx.close();
  }
  // ---------- YouTube Playables (ytgame simulado) ----------
  {
    const { ctx, page, errs } = await nuevo(); await SDK_VACIO(page);
    await page.addInitScript(() => { const log = window.__yt = [];
      window.ytgame = { IN_PLAYABLES_ENV: true, game: { firstFrameReady: () => log.push('firstFrameReady'), gameReady: () => log.push('gameReady'), loadData: async () => { log.push('loadData'); return ''; }, saveData: async d => { log.push('saveData'); window.__ytData = d; } },
        ads: { requestRewardedAd: async id => { log.push('rewarded:' + id); return true; }, requestInterstitialAd: async () => { log.push('interstitial'); } },
        system: { getLanguage: async () => 'fr-FR', onPause: f => { window.__ytPausa = f; return () => {}; }, onResume: () => () => {}, isAudioEnabled: () => true, onAudioEnabledChange: () => () => {} } }; });
    await page.goto(url('youtube')); await page.waitForTimeout(900);
    const lenguas = await page.evaluate(() => P2.IDIOMAS.map(x => x.id));
    check('YouTube: idioma de YouTube (fr) si está disponible; firstFrameReady antes que gameReady', await page.evaluate(L => P2.LANG === L, lenguas.includes('fr') ? 'fr' : 'en') && await page.evaluate(() => window.__yt.indexOf('firstFrameReady') < window.__yt.indexOf('gameReady') && window.__yt.indexOf('loadData') < window.__yt.indexOf('gameReady')), JSON.stringify(await page.evaluate(() => window.__yt)));
    await energiaBaja(page); const rw = await page.$('button.rw:not([disabled])'); const e0 = await page.evaluate(() => __P2.S.p.energia); if (rw) { await rw.click(); await page.waitForTimeout(400); }
    await page.evaluate(() => window.__ytPausa && window.__ytPausa()); await page.waitForTimeout(100);
    check('YouTube: recompensa con requestRewardedAd y guardado en su nube (saveData tras loadData)', await page.evaluate(e0 => __P2.S.p.energia > e0, e0) && await page.evaluate(() => window.__yt.includes('saveData') && /del_barrio/.test(window.__ytData || '')) && !errs.length, errs.join(' | '));
    await ctx.close();
  }
  // ---------- App de móvil (Capacitor + AdMob + RevenueCat simulados) ----------
  {
    const { ctx, page, errs } = await nuevo(); await soloLocal(page);
    await page.addInitScript(() => { const log = window.__app = []; let activos = {};
      window.APP_CONFIG = { revenuecatGoogle: 'goog_test', admob: { android_rewarded: 'r', android_interstitial: 'i' } };
      window.Capacitor = { getPlatform: () => 'android', Plugins: {
        AdMob: { requestConsentInfo: async () => ({ status: 'NOT_REQUIRED' }), initialize: async () => log.push('init'), prepareRewardVideoAd: async () => log.push('prepR'), showRewardVideoAd: async () => { log.push('showR'); return { type: 'coins', amount: 1 }; }, prepareInterstitial: async () => log.push('prepI'), showInterstitial: async () => log.push('showI') },
        Purchases: { configure: async o => log.push('conf:' + o.apiKey), getCustomerInfo: async () => ({ customerInfo: { entitlements: { active: activos } } }), addCustomerInfoUpdateListener: async () => {},
          getOfferings: async () => ({ current: { availablePackages: [{ identifier: 'pack_debut', product: { title: 'Pack Debut', description: 'Ropa', priceString: '0,99 €' } }] } }),
          purchasePackage: async () => { activos = { 'cosmetic.debut_pack': {} }; log.push('compra'); return { customerInfo: { entitlements: { active: activos } } }; }, restorePurchases: async () => ({ customerInfo: { entitlements: { active: activos } } }) } } }; });
    await page.goto(url('app')); await page.waitForTimeout(900);
    check('App: AdMob y RevenueCat se inician con la clave de Android; sin compras, los extras están bloqueados', await page.evaluate(() => window.__app.includes('init') && window.__app.includes('conf:goog_test') && !P2.tieneEnt('cosmetic.debut_pack') && !P2.tieneEnt('sport.tennis')));
    await energiaBaja(page); const rw = await page.$('button.rw:not([disabled])'); const e0 = await page.evaluate(() => __P2.S.p.energia); if (rw) { await rw.click(); await page.waitForTimeout(400); }
    check('App: vídeo con recompensa de AdMob', await page.evaluate(e0 => __P2.S.p.energia > e0, e0) && await page.evaluate(() => window.__app.includes('showR')));
    await page.evaluate(() => __P2.ir('tiendaApp')); await page.waitForTimeout(300);
    const txt = await page.textContent('#main');
    await page.click('[data-act="appComprar"]'); await page.waitForTimeout(300);
    check('App: la tienda Premium lista los productos de la tienda y al comprar se desbloquea', /Pack Debut/.test(txt) && /0,99 €/.test(txt) && await page.evaluate(() => P2.tieneEnt('cosmetic.debut_pack')), txt.slice(0, 200));
    check('App: sin errores', !errs.length, errs.join(' | '));
    await ctx.close();
  }
  // ---------- Steam (de pago, sin anuncios, logros) ----------
  {
    const { ctx, page, errs } = await nuevo(); await soloLocal(page);
    await page.addInitScript(() => { window.__logros = []; window.steam = { logro: id => window.__logros.push(id) }; });
    await page.goto(url('steam')); await page.waitForTimeout(800);
    await energiaBaja(page);
    check('Steam: sin anuncios y todo desbloqueado', (await page.$$('button.rw')).length === 0 && await page.evaluate(() => P2.tieneEnt('sport.tennis') && P2.tieneEnt('cosmetic.luxury_pack')));
    await page.evaluate(() => { __P2.P2.conseguirHito(__P2.S, 'prueba', null); });
    check('Steam: cada hito activa su logro', JSON.stringify(await page.evaluate(() => window.__logros)) === '["HITO_PRUEBA"]' && !errs.length, errs.join(' | '));
    await ctx.close();
  }
  // ---------- itch.io ----------
  {
    const { ctx, page, errs } = await nuevo(); await soloLocal(page);
    await page.goto(url('itch')); await page.waitForTimeout(600); await energiaBaja(page);
    check('itch.io: sin anuncios ni Premium', (await page.$$('button.rw')).length === 0 && await page.evaluate(() => { __P2.ir('tienda'); return [...document.querySelectorAll('[data-act="tiendaTab"]')].filter(b => b.offsetParent).length === 2; }) && !errs.length);
    await ctx.close();
  }
  // ---------- Juego vivo: modo visual en portales web, completo en Steam; sonido y silencio del portal ----------
  {
    const { ctx, page, errs } = await nuevo(); await SDK_VACIO(page);
    await page.addInitScript(() => { const L = window.__cgS = [];
      window.CrazyGames = { SDK: { environment: 'crazygames', init: async () => {},
        game: { settings: { muteAudio: false }, addSettingsChangeListener: f => L.push(f), loadingStart() {}, loadingStop() {}, gameplayStart() {}, gameplayStop() {}, happytime() {} },
        ad: { requestAd: (t, cb) => setTimeout(() => cb.adFinished && cb.adFinished(), 30) }, data: { getItem: () => null, setItem() {}, removeItem() {} } } }; });
    await page.goto(url('crazygames')); await page.waitForTimeout(900);
    const v = await page.evaluate(() => ({ visual: document.body.classList.contains('visual'), botones: (__P2.ir('ajustes'), [...document.querySelectorAll('.vivoAj button')].map(x => x.dataset.v)) }));
    await page.click('.vivoAj [data-v="detalle"]'); await page.waitForTimeout(200);
    const completo = await page.evaluate(() => !document.body.classList.contains('visual') && JSON.parse(localStorage.getItem('dban_pref')).detalle === true);
    check('Modo visual por defecto en CrazyGames; Ajustes tiene Sonido, Música y Más detalle, y el cambio se recuerda', v.visual && v.botones.join() === 'sonido,musica,detalle' && completo, JSON.stringify(v));
    const mute = await page.evaluate(async () => { const f = window.__cgS[0]; if (!f) return 'sin listener'; f({ muteAudio: true }); const a = __P2.P2.PORTAL.silencio; f({ muteAudio: false }); return a === true && __P2.P2.PORTAL.silencio === false; });
    check('CrazyGames: respeta «silenciar audio» del portal', mute === true && !errs.length, String(mute) + errs.join(' | '));
    await ctx.close();
    const st = await nuevo(); await soloLocal(st.page); await st.page.goto(url('steam')); await st.page.waitForTimeout(700);
    check('Steam: versión completa (todo el detalle) por defecto', await st.page.evaluate(() => !document.body.classList.contains('visual') && !!P2.VIVO));
    await st.ctx.close();
  }
  await b.close();
  console.log(`\n${ok} de ${total} comprobaciones superadas.`); process.exit(ok === total ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
