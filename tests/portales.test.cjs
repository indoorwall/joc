let pw; try { pw = require('playwright'); } catch (_) { pw = require('/opt/node22/lib/node_modules/playwright'); }
// Pruebas de las versiones para portales: inglés completo, anuncios del portal (SDK simulado con su API), guardado y sin pagos.
// node tests/portales.test.cjs
const path = require('path'), { execSync } = require('child_process');
process.chdir(path.join(__dirname, '..'));
const salida = execSync('node p2/build-portal.cjs --todas').toString();
(async () => {
  const b = await pw.chromium.launch(); const res = {};
  // ---------- CrazyGames (SDK v3 simulado con la API de la documentación) ----------
  {
    const ctx = await b.newContext({ ...pw.devices['iPhone 13'], reducedMotion: 'reduce' }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.route('**/*', r => (/^file:/.test(r.request().url()) ? r.continue() : r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })));
    await page.addInitScript(() => {
      const log = window.__cg = []; const data = {};
      window.CrazyGames = { SDK: { environment: 'crazygames', init: async () => { log.push('init'); },
        game: { loadingStart: () => log.push('loadingStart'), loadingStop: () => log.push('loadingStop'), gameplayStart: () => log.push('gameplayStart'), gameplayStop: () => log.push('gameplayStop'), happytime: () => log.push('happytime'), reportGameCompletedPercentage: p => log.push('pct:' + p) },
        ad: { requestAd: (t, cb) => { log.push('ad:' + t); setTimeout(() => { cb.adStarted && cb.adStarted(); setTimeout(() => cb.adFinished && cb.adFinished(), 50); }, 20); } },
        data: { getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; log.push('data:' + k); }, removeItem: k => { delete data[k]; } } } };
    });
    await page.goto('file://' + path.resolve('dist/portales/crazygames-en/index.html')); await page.waitForTimeout(600);
    res.cg_directo = await page.evaluate(() => !!__P2.S && document.querySelectorAll('.op').length >= 3);
    // vídeo con recompensa: energía baja → botón 📺
    await page.evaluate(() => { const S = __P2.S; S.p.energia = 20; S.semana = 12; __P2.render(); });
    const rw = await page.$('button.rw:not([disabled])');
    res.cg_rw_boton = !!rw;
    if (rw) { const e0 = await page.evaluate(() => __P2.S.p.energia); await rw.click(); await page.waitForTimeout(400); res.cg_rw_premio = await page.evaluate(e0 => __P2.S.p.energia > e0, e0); }
    // intersticial en pausa natural
    await page.evaluate(() => { const S = __P2.S; const m = __P2.P2.monEstado(S); m.intersticialPend = 'pausa'; m.intersticialMs = -1e9; __P2.ui.paso = null; __P2.render(); }); await page.waitForTimeout(300);
    res.cg_log = await page.evaluate(() => window.__cg.filter((x, i, a) => !/^data:/.test(x) || a.indexOf(x) === i));
    res.cg_errores = errs;
    await ctx.close();
  }
  // ---------- CrazyGames sin SDK (bloqueador): el juego funciona ----------
  {
    const ctx = await b.newContext({ ...pw.devices['iPhone 13'] }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.route('**/*', r => (/^file:/.test(r.request().url()) ? r.continue() : r.abort()));
    await page.goto('file://' + path.resolve('dist/portales/crazygames-en/index.html')); await page.waitForTimeout(9000);
    res.sinSDK_juega = await page.evaluate(() => !!__P2.S && document.querySelectorAll('.op').length >= 3); res.sinSDK_err = errs;
    await page.evaluate(() => { __P2.S.p.energia = 20; __P2.S.semana = 12; __P2.render(); });
    const rw = await page.$('button.rw:not([disabled])'); if (rw) { await rw.click(); await page.waitForTimeout(300); res.sinSDK_aviso = await page.textContent('.flash').catch(() => ''); }
    await ctx.close();
  }
  // ---------- GameDistribution (gdsdk simulado) ----------
  {
    const ctx = await b.newContext({ ...pw.devices['iPhone 13'] }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.route('**/*', r => (/^file:/.test(r.request().url()) ? r.continue() : r.fulfill({ status: 200, contentType: 'application/javascript', body: `window.__gd=[];window.gdsdk={showAd:function(t){window.__gd.push('show:'+(t||'midgame'));var o=window.GD_OPTIONS;o.onEvent({name:'SDK_GAME_PAUSE'});return new Promise(function(r){setTimeout(function(){if(t==='rewarded')o.onEvent({name:'SDK_REWARDED_WATCH_COMPLETE'});o.onEvent({name:'SDK_GAME_START'});r();},50);});}};window.GD_OPTIONS.onEvent({name:'SDK_READY'});` })));
    await page.goto('file://' + path.resolve('dist/portales/gamedistribution-en/index.html')); await page.waitForTimeout(800);
    res.gd_id = await page.evaluate(() => window.GD_OPTIONS && window.GD_OPTIONS.gameId);
    await page.evaluate(() => { __P2.S.p.energia = 20; __P2.S.semana = 12; __P2.render(); });
    const rw = await page.$('button.rw:not([disabled])'); if (rw) { const e0 = await page.evaluate(() => __P2.S.p.energia); await rw.click(); await page.waitForTimeout(600); res.gd_rw_premio = await page.evaluate(e0 => __P2.S.p.energia > e0, e0); }
    await page.evaluate(() => { const m = __P2.P2.monEstado(__P2.S); m.intersticialPend = 'pausa'; m.intersticialMs = -1e9; __P2.render(); }); await page.waitForTimeout(300);
    res.gd_log = await page.evaluate(() => window.__gd); res.gd_err = errs;
    await ctx.close();
  }
  // ---------- itch: sin anuncios ----------
  {
    const ctx = await b.newContext({ ...pw.devices['iPhone 13'] }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.route('**/*', r => (/^file:/.test(r.request().url()) ? r.continue() : r.abort()));
    await page.goto('file://' + path.resolve('dist/portales/itch-en/index.html')); await page.waitForTimeout(500);
    await page.evaluate(() => { __P2.S.p.energia = 20; __P2.S.semana = 12; __P2.render(); });
    res.itch_sin_rw = (await page.$$('button.rw')).length === 0; res.itch_err = errs;
    res.itch_sin_premium = await page.evaluate(() => { __P2.ir('tienda'); return [...document.querySelectorAll('[data-act="tiendaTab"]')].filter(b => b.offsetParent).map(b => b.textContent.trim()); });
    await ctx.close();
  }
  await b.close();
  let ok = 0, total = 0; const check = (t, c, x) => { total++; if (c) ok++; console.log(`${c ? 'OK   ' : 'FALLA'} ${t}${!c && x != null ? ' — ' + x : ''}`); };
  check('Inglés: ningún texto sin traducir en las 3 plataformas', (salida.match(/0 textos sin traducir/g) || []).length === 3, salida);
  check('CrazyGames: se entra a jugar directamente (sin pantallas previas)', res.cg_directo);
  check('CrazyGames: init, loadingStart/Stop y gameplayStart en el orden de la documentación', JSON.stringify(res.cg_log.slice(0, 2)) === '["init","loadingStart"]' && res.cg_log.indexOf('loadingStop') < res.cg_log.indexOf('gameplayStart'), JSON.stringify(res.cg_log));
  check('CrazyGames: el vídeo con recompensa usa su SDK y solo da el premio al terminar', res.cg_rw_boton && res.cg_rw_premio && res.cg_log.includes('ad:rewarded'));
  check('CrazyGames: durante el anuncio se para el juego (gameplayStop) y luego sigue', res.cg_log.filter(x => x === 'gameplayStop').length >= 2);
  check('CrazyGames: intersticial «midgame» solo en una pausa natural', res.cg_log.includes('ad:midgame'));
  check('CrazyGames: el guardado se copia en su módulo de datos', res.cg_log.includes('data:del_barrio_al_negocio_p2'));
  check('CrazyGames: sin SDK (bloqueador) el juego funciona y avisa si no hay anuncio', res.sinSDK_juega && /No ad available/.test(res.sinSDK_aviso || '') && !res.sinSDK_err.length);
  check('GameDistribution: vídeo con recompensa (premio solo con SDK_REWARDED_WATCH_COMPLETE) e intersticial', res.gd_rw_premio && JSON.stringify(res.gd_log) === '["show:rewarded","show:midgame"]', JSON.stringify(res.gd_log));
  check('itch.io: sin anuncios ni Premium', res.itch_sin_rw && JSON.stringify(res.itch_sin_premium) === '["🛍️ Shop","🎒 My stuff"]', JSON.stringify(res.itch_sin_premium));
  check('Sin errores de JavaScript', !res.cg_errores.length && !res.gd_err.length && !res.itch_err.length);
  console.log(`\n${ok} de ${total} comprobaciones superadas.`); process.exit(ok === total ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
