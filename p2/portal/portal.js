/* =====================================================================
   PORTALES (CrazyGames, GameDistribution, itch.io): anuncios del portal y guardado
   Solo entra en p2/build-portal.cjs. En los portales:
   - No hay pagos, cuenta ni nube: todo el contenido está desbloqueado y gratis.
   - Los anuncios son los del portal: vídeo con recompensa (las mismas recompensas y límites
     del juego: vida extra, cupón, oferta, energía…) e intersticiales solo en pausas naturales.
   - Si el portal no da anuncio (bloqueador, sin inventario…), el juego sigue igual: nunca se bloquea.
   ===================================================================== */
(function (P2) {
  'use strict';
  const ID = '__PLATAFORMA__', GD_ID = '__GD_ID__';
  // Todo desbloqueado, salvo «quitar anuncios» (en un portal, los anuncios son su manera de pagar el juego)
  P2.tieneEnt = e => !/^ads\./.test(e);
  const P = P2.PORTAL = { id: ID, activo: false, listo: Promise.resolve(), jugando: false,
    rewarded: () => Promise.resolve(false), interstitial: () => Promise.resolve(), gameplay() {}, feliz() {}, progreso() {}, guardarDatos() {}, cargarDatos: () => Promise.resolve(), cargaFin() {} };
  const conTiempo = (pr, ms, def) => Promise.race([pr, new Promise(r => setTimeout(() => r(def), ms))]);

  if (ID === 'crazygames') {
    const SDK = () => window.CrazyGames && window.CrazyGames.SDK;
    P.listo = (async () => {
      try { await conTiempo(SDK().init(), 8000); P.activo = SDK().environment !== 'disabled'; if (P.activo) SDK().game.loadingStart(); } catch (_) { P.activo = false; }
    })();
    P.cargaFin = () => { try { if (P.activo) SDK().game.loadingStop(); } catch (_) { /* */ } };
    P.gameplay = on => { if (!P.activo || on === P.jugando) return; P.jugando = on; try { on ? SDK().game.gameplayStart() : SDK().game.gameplayStop(); } catch (_) { /* */ } };
    const anuncio = tipo => new Promise(res => {
      if (!P.activo) return res(false);
      let fin = false; const acabar = ok => { if (fin) return; fin = true; P.gameplay(true); res(ok); };
      try { P.gameplay(false); SDK().ad.requestAd(tipo, { adStarted: () => {}, adFinished: () => acabar(true), adError: () => acabar(false) }); } catch (_) { acabar(false); }
      setTimeout(() => acabar(false), 90000);
    });
    P.rewarded = () => anuncio('rewarded');
    P.interstitial = () => anuncio('midgame');
    P.feliz = () => { try { if (P.activo) SDK().game.happytime(); } catch (_) { /* */ } };
    P.progreso = pct => { try { if (P.activo && SDK().game.reportGameCompletedPercentage) SDK().game.reportGameCompletedPercentage(Math.max(0, Math.min(100, Math.round(pct)))); } catch (_) { /* */ } };
    // Guardado: el módulo de datos del portal (sincroniza entre dispositivos si la persona entra en CrazyGames)
    P.guardarDatos = (k, v) => { try { if (P.activo) (v == null ? SDK().data.removeItem(k) : SDK().data.setItem(k, v)); } catch (_) { /* */ } };
    P.cargarDatos = async claves => {
      try { if (!P.activo) return; for (const k of claves()) { const v = SDK().data.getItem(k); if (v != null && localStorage.getItem(k) == null) localStorage.setItem(k, v); } } catch (_) { /* */ }
    };
  }

  if (ID === 'gamedistribution') {
    let premiado = false, alAcabar = null;
    window.GD_OPTIONS = { gameId: GD_ID, onEvent: ev => {
      switch (ev.name) {
        case 'SDK_READY': P.activo = true; break;
        case 'SDK_GAME_PAUSE': P.gameplay(false); break;
        case 'SDK_GAME_START': P.gameplay(true); if (alAcabar) { const f = alAcabar; alAcabar = null; f(); } break;
        case 'SDK_REWARDED_WATCH_COMPLETE': premiado = true; break;
        default: break;
      }
    } };
    (function (d, s, id) { if (d.getElementById(id)) return; const js = d.createElement(s); js.id = id; js.src = 'https://html5.api.gamedistribution.com/main.min.js'; const f = d.getElementsByTagName(s)[0]; f.parentNode.insertBefore(js, f); })(document, 'script', 'gamedistribution-jssdk');
    P.gameplay = on => { P.jugando = on; };
    const gd = () => (typeof window.gdsdk !== 'undefined' && window.gdsdk) || null;
    P.rewarded = () => {
      const G = gd(); if (!G) return Promise.resolve(false);
      premiado = false;
      return conTiempo(Promise.resolve(G.showAd('rewarded')).then(() => new Promise(r => setTimeout(() => r(premiado), 300))).catch(() => false), 90000, false);
    };
    P.interstitial = () => { const G = gd(); if (!G) return Promise.resolve(); return conTiempo(new Promise(r => { alAcabar = r; Promise.resolve(G.showAd()).catch(() => r()); }), 60000); };
  }
  // itch.io: sin anuncios (allí la gente apoya con donaciones). Las recompensas por anuncio no se ofrecen.

  // Espejo del guardado en el portal (solo las claves del juego)
  if (ID === 'crazygames') {
    const esJuego = k => /^del_barrio/.test(k);
    try {
      const set = Storage.prototype.setItem, del = Storage.prototype.removeItem;
      Storage.prototype.setItem = function (k, v) { set.call(this, k, v); if (this === window.localStorage && esJuego(k)) P.guardarDatos(k, String(v)); };
      Storage.prototype.removeItem = function (k) { del.call(this, k); if (this === window.localStorage && esJuego(k)) P.guardarDatos(k, null); };
    } catch (_) { /* */ }
  }
})(globalThis.P2 = globalThis.P2 || {});
