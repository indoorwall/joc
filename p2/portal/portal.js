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
  if (ID === 'itch') P.sinAnuncios = true;

  // ---------- YouTube Playables (SDK ytgame) ----------
  // firstFrameReady lo llama el cargador; gameReady, cuando ya se puede jugar. Guardado en la nube de YouTube (una cadena).
  if (ID === 'youtube') {
    const yt = () => window.ytgame;
    P.activo = !!(yt() && yt().IN_PLAYABLES_ENV);
    P.jugable = () => { try { yt().game.gameReady(); } catch (_) { /* */ } };
    P.rewarded = () => { if (!P.activo) return Promise.resolve(false); return conTiempo(Promise.resolve(yt().ads.requestRewardedAd('premio')).then(ok => !!ok).catch(() => false), 90000, false); };
    P.interstitial = () => { if (!P.activo) return Promise.resolve(); return conTiempo(Promise.resolve(yt().ads.requestInterstitialAd()).catch(() => null), 60000); };
    // Guardado: todas las claves del juego en una cadena; primero se carga (lo exige el SDK) y luego se guarda
    let cargado = false, pendiente = null;
    const volcar = () => { if (!P.activo || !cargado) return; const o = {}; for (const k of Object.keys(localStorage)) if (/^del_barrio/.test(k)) o[k] = localStorage.getItem(k); try { yt().game.saveData(JSON.stringify(o)).catch(() => null); } catch (_) { /* */ } };
    P.cargarDatos = async () => {
      if (!P.activo) return;
      try { const txt = await yt().game.loadData(); cargado = true; if (txt && !Object.keys(localStorage).some(k => /^del_barrio/.test(k))) { const o = JSON.parse(txt); for (const k of Object.keys(o)) localStorage.setItem(k, o[k]); } } catch (_) { cargado = true; }
    };
    P.guardarDatos = () => { clearTimeout(pendiente); pendiente = setTimeout(volcar, 1500); };
    try { yt().system.onPause(() => { P.pausado = true; volcar(); try { P2.VIVO && P2.VIVO.pausa(true); } catch (_) { /* */ } }); yt().system.onResume(() => { P.pausado = false; try { P2.VIVO && P2.VIVO.pausa(false); } catch (_) { /* */ } }); } catch (_) { /* */ }
  }

  // ---------- App de móvil (Capacitor): AdMob para anuncios y RevenueCat para compras de Google/Apple ----------
  // Los complementos nativos se usan a través de Capacitor.Plugins (ver apps/movil/LEEME.md). Las claves se ponen en apps/movil/config.js.
  if (ID === 'app') {
    const C = () => (window.Capacitor && window.Capacitor.Plugins) || {}, CFG = window.APP_CONFIG || {};
    const plataforma = () => (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || 'web';
    // Compras: lo que tiene la persona (entitlements de RevenueCat con los mismos ids que el juego); lo base, gratis
    const GRATIS = /^(sport\.football)$/;
    let activos = new Set(JSON.parse(localStorage.getItem('dban_app_ents') || '[]'));
    P2.tieneEnt = e => GRATIS.test(e) || activos.has(e) || (activos.has('pack.all') && !/^ads\./.test(e));
    const guardarEnts = info => { try { activos = new Set(Object.keys((info && info.entitlements && info.entitlements.active) || {})); localStorage.setItem('dban_app_ents', JSON.stringify([...activos])); } catch (_) { /* */ } };
    P.tienda = true;
    P.listo = (async () => {
      try {
        const A = C().AdMob;
        if (A) { const ci = await A.requestConsentInfo(); if (ci && ci.isConsentFormAvailable && ci.status === 'REQUIRED') await A.showConsentForm(); await A.initialize({}); P.activo = true; }
      } catch (_) { P.activo = false; }
      try {
        const R = C().Purchases, key = plataforma() === 'ios' ? CFG.revenuecatApple : CFG.revenuecatGoogle;
        if (R && key) { await R.configure({ apiKey: key }); const r = await R.getCustomerInfo(); guardarEnts(r.customerInfo || r); R.addCustomerInfoUpdateListener(info => guardarEnts(info)); P.compras = true; }
      } catch (_) { P.compras = false; }
    })();
    const ID_ANUNCIO = tipo => (CFG.admob || {})[`${plataforma()}_${tipo}`];
    P.rewarded = async () => {
      const A = C().AdMob; if (!P.activo || !A || P2.tieneEnt('ads.remove')) return false;
      try { await A.prepareRewardVideoAd({ adId: ID_ANUNCIO('rewarded') }); const r = await A.showRewardVideoAd(); return !!r; } catch (_) { return false; }
    };
    P.interstitial = async () => {
      const A = C().AdMob; if (!P.activo || !A || P2.tieneEnt('ads.remove_interstitial') || P2.tieneEnt('ads.remove')) return;
      try { await A.prepareInterstitial({ adId: ID_ANUNCIO('interstitial') }); await A.showInterstitial(); } catch (_) { /* */ }
    };
    // Tienda Premium de la app: productos de RevenueCat (offering actual)
    P.productos = async () => { const R = C().Purchases; if (!R || !P.compras) return []; const o = await R.getOfferings(); const cur = (o && (o.current || (o.offerings && o.offerings.current))) || null; return cur ? cur.availablePackages : []; };
    P.comprar = async pkg => { const R = C().Purchases; const r = await R.purchasePackage({ aPackage: pkg }); guardarEnts(r.customerInfo); return r; };
    P.restaurar = async () => { const R = C().Purchases; const r = await R.restorePurchases(); guardarEnts(r.customerInfo || r); return r; };
    // Pantalla «Premium» de la app (en «Mi mundo»): productos de la tienda de Google/Apple con su precio, comprar y restaurar
    P.alCargarModulos = () => {
      const UIX = P2.UIX; if (!UIX) return;
      const SEC = { id: 'tiendaApp', ic: '💎', n: 'Premium', grupo: 'yo', cond: () => false };   // siempre visible (por seccionesVisibles), pero nunca se anuncia como «nuevo»
      P2.SECCIONES.push(SEC); const vis = P2.seccionesVisibles; P2.seccionesVisibles = s => vis(s).concat(SEC);
      const mundo = UIX.mundo; UIX.mundo = s => (mundo ? mundo(s) : []).concat([['tiendaApp', '💎', 'Premium', '#7c3aed']]);
      let lista = null, cargando = false, error = '';
      // Textos de esta pantalla (el adaptador no pasa por el traductor del juego)
      const TX = {
        es: ['Ropa y packs exclusivos, más deportes, expansiones y quitar anuncios. Nada da ventaja en el juego.', 'Cargando…', 'La tienda no está disponible ahora.', 'Restaurar compras', '💎 ¡Gracias! Ya lo tienes.', '✅ Compras restauradas.', '⚠️ No se ha podido completar la compra.', '⚠️ No se han podido restaurar las compras.'],
        en: ['Exclusive outfits and packs, more sports, expansions and ad removal. Nothing gives an in-game advantage.', 'Loading…', 'The store is not available right now.', 'Restore purchases', '💎 Thank you! It\'s yours.', '✅ Purchases restored.', '⚠️ The purchase could not be completed.', '⚠️ Purchases could not be restored.'],
        pt: ['Roupas e pacotes exclusivos, mais esportes, expansões e remover anúncios. Nada dá vantagem no jogo.', 'Carregando…', 'A loja não está disponível agora.', 'Restaurar compras', '💎 Obrigado! Já é seu.', '✅ Compras restauradas.', '⚠️ Não foi possível concluir a compra.', '⚠️ Não foi possível restaurar as compras.'],
        fr: ['Tenues et packs exclusifs, plus de sports, extensions et suppression des pubs. Rien ne donne d\'avantage en jeu.', 'Chargement…', 'La boutique n\'est pas disponible pour le moment.', 'Restaurer les achats', '💎 Merci ! C\'est à toi.', '✅ Achats restaurés.', '⚠️ L\'achat n\'a pas pu aboutir.', '⚠️ Impossible de restaurer les achats.'],
        de: ['Exklusive Outfits und Pakete, mehr Sportarten, Erweiterungen und keine Werbung. Nichts verschafft einen Spielvorteil.', 'Wird geladen…', 'Der Shop ist gerade nicht verfügbar.', 'Käufe wiederherstellen', '💎 Danke! Es gehört dir.', '✅ Käufe wiederhergestellt.', '⚠️ Der Kauf konnte nicht abgeschlossen werden.', '⚠️ Käufe konnten nicht wiederhergestellt werden.'],
        tr: ['Özel kıyafetler ve paketler, daha fazla spor, genişletmeler ve reklamsız oyun. Hiçbiri oyunda avantaj sağlamaz.', 'Yükleniyor…', 'Mağaza şu anda kullanılamıyor.', 'Satın alımları geri yükle', '💎 Teşekkürler! Artık senin.', '✅ Satın alımlar geri yüklendi.', '⚠️ Satın alma tamamlanamadı.', '⚠️ Satın alımlar geri yüklenemedi.'],
        id: ['Pakaian dan paket eksklusif, lebih banyak olahraga, ekspansi, dan hapus iklan. Tidak ada yang memberi keunggulan dalam game.', 'Memuat…', 'Toko sedang tidak tersedia.', 'Pulihkan pembelian', '💎 Terima kasih! Sudah jadi milikmu.', '✅ Pembelian dipulihkan.', '⚠️ Pembelian tidak dapat diselesaikan.', '⚠️ Pembelian tidak dapat dipulihkan.'],
      }, tx = i => (TX[P2.LANG] || TX.en)[i];
      UIX.vistas.tiendaApp = (s, H) => {
        if (!lista && !cargando) { cargando = true; P.productos().then(l => { lista = l; cargando = false; H.render(); }).catch(e => { error = String(e && e.message || e); lista = []; cargando = false; H.render(); }); }
        const fila = (p, i) => { const pr = p.product || {}; return `<div class="card"><h3>${H.esc(pr.title || p.identifier)}</h3><p class="small">${H.esc(pr.description || '')}</p><button class="btn full" data-act="appComprar" data-i="${i}">${H.esc(pr.priceString || '')}</button></div>`; };
        return `<div class="card"><h2>💎 Premium</h2><p class="small">${H.esc(tx(0))}</p></div>
          ${cargando ? `<p class="small">${tx(1)}</p>` : lista && lista.length ? lista.map(fila).join('') : `<p class="small">${H.esc(tx(2))}${error ? ' ' + H.esc(error) : ''}</p>`}
          <button class="btn w full" data-act="appRestaurar">${H.esc(tx(3))}</button>`;
      };
      UIX.acciones.appComprar = (s, b, H) => { const p = lista && lista[+b.dataset.i]; if (!p) return; P.comprar(p).then(() => H.hecho(null, tx(4))).catch(e => H.hecho(e && e.code === 'PURCHASE_CANCELLED_ERROR' || /cancel/i.test(String(e && e.message)) ? null : tx(6), null)); };
      UIX.acciones.appRestaurar = (s, b, H) => { P.restaurar().then(() => H.hecho(null, tx(5))).catch(() => H.hecho(tx(7), null)); };
    };
  }

  // ---------- Steam (Electron): juego de pago, sin anuncios y con todo incluido. Logros de Steam por hitos ----------
  if (ID === 'steam') {
    P.sinAnuncios = true;
    P2.tieneEnt = () => true;
    const logro = id => { try { if (window.steam && window.steam.logro) window.steam.logro(id); } catch (_) { /* */ } };
    P.alCargarModulos = () => {
      const hito = P2.conseguirHito;
      P2.conseguirHito = function (s, id, R) { const ok = hito.apply(this, arguments); if (ok) logro('HITO_' + String(id).toUpperCase()); return ok; };
    };
  }

  // Espejo del guardado en el portal (solo las claves del juego)
  if (ID === 'crazygames') {
    const esJuego = k => /^del_barrio/.test(k);
    try {
      const set = Storage.prototype.setItem, del = Storage.prototype.removeItem;
      Storage.prototype.setItem = function (k, v) { set.call(this, k, v); if (this === window.localStorage && esJuego(k)) P.guardarDatos(k, String(v)); };
      Storage.prototype.removeItem = function (k) { del.call(this, k); if (this === window.localStorage && esJuego(k)) P.guardarDatos(k, null); };
    } catch (_) { /* */ }
  }

  // ---------- Sonido: silencio durante los anuncios y cuando el portal lo pide ----------
  const vivo = () => P2.VIVO;
  const conPausa = f => function () { try { vivo() && vivo().pausa(true); } catch (_) { /* */ } const r = Promise.resolve(f.apply(this, arguments)); const fin = () => { try { vivo() && vivo().pausa(false); } catch (_) { /* */ } }; r.then(fin, fin); return r; };
  P.rewarded = conPausa(P.rewarded); P.interstitial = conPausa(P.interstitial);
  P.silencio = false;
  const silenciar = on => { P.silencio = !!on; try { vivo() && vivo().silencioExterno(P.silencio); } catch (_) { /* */ } };
  if (ID === 'crazygames') {
    P.listo.then(() => { try { if (!P.activo) return; const g = window.CrazyGames.SDK.game; silenciar(g.settings && g.settings.muteAudio); if (g.addSettingsChangeListener) g.addSettingsChangeListener(st => silenciar(st && st.muteAudio)); } catch (_) { /* */ } });
  }
  if (ID === 'youtube') {
    try { const y = window.ytgame; if (y && y.IN_PLAYABLES_ENV) { silenciar(!y.system.isAudioEnabled()); y.system.onAudioEnabledChange(on => silenciar(!on)); } } catch (_) { /* */ }
  }
  P.alSilencio = silenciar;
})(globalThis.P2 = globalThis.P2 || {});
