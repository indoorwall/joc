/* =====================================================================
   JUEGO VIVO: sonido, música, vibración y modo visual
   - Sonido y música sintetizados en el navegador (Web Audio): sin archivos ni derechos de terceros.
   - Efectos según lo que pasa en pantalla (toque, dinero, subir/bajar, victoria, fallo, desbloqueo).
   - Música de fondo suave en bucle (acordes, bajo y ritmo), con volumen bajo.
   - Se silencia sola durante los anuncios, con la pestaña oculta o si el portal lo pide (silencio externo).
   - Modo visual (portales web): menos texto en pantalla; los detalles siguen a un toque.
     Modo completo (app, Steam, prototipo): todo el detalle. Se cambia en Ajustes.
   ===================================================================== */
(function (P2) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;   // pruebas sin navegador

  // ---------- Preferencias (por persona, en este navegador) ----------
  const CLAVE = 'dban_pref';
  const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (_) { return {}; } };
  const pref = Object.assign({ sonido: true, musica: true, detalle: null }, leer());
  const guardarPref = () => { try { localStorage.setItem(CLAVE, JSON.stringify(pref)); } catch (_) { /* */ } };
  const detallado = () => (pref.detalle == null ? !P2.MODO_VISUAL : !!pref.detalle);

  // ---------- Motor de audio ----------
  let ctx = null, master = null, gSfx = null, gMus = null, ruido = null, externo = !!(P2.PORTAL && P2.PORTAL.silencio), pausado = false, oculto = false;
  function audio() {
    if (ctx) return ctx;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    try { ctx = new C(); } catch (_) { return null; }
    master = ctx.createGain(); master.connect(ctx.destination);
    gSfx = ctx.createGain(); gSfx.gain.value = 0.55; gSfx.connect(master);
    gMus = ctx.createGain(); gMus.gain.value = 0; gMus.connect(master);
    const n = ctx.sampleRate * 0.5, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    ruido = b; volumen();
    return ctx;
  }
  const silencio = () => externo || pausado || oculto;
  function volumen() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(silencio() ? 0 : 1, t, 0.05);
    gSfx.gain.setTargetAtTime(pref.sonido ? 0.55 : 0, t, 0.05);
    gMus.gain.setTargetAtTime(pref.musica ? 0.1 : 0, t, 0.4);
  }
  function tono(f, t0, dur, { tipo = 'triangle', vol = 0.3, hasta = null, salida = gSfx, ataque = 0.005 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t0); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(salida); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function golpe(t0, dur, vol, frec, salida) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruido; f.type = 'highpass'; f.frequency.value = frec;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(salida); s.start(t0); s.stop(t0 + dur + 0.02);
  }
  const NOTA = n => 440 * Math.pow(2, (n - 69) / 12);   // MIDI → Hz
  const EFECTOS = {
    toque: t => tono(720, t, 0.05, { tipo: 'square', vol: 0.06 }),
    moneda: t => { tono(NOTA(83), t, 0.08, { tipo: 'square', vol: 0.09 }); tono(NOTA(88), t + 0.07, 0.22, { tipo: 'square', vol: 0.09 }); },
    sube: t => [72, 76, 79].forEach((n, i) => tono(NOTA(n), t + i * 0.07, 0.18, { vol: 0.16 })),
    baja: t => [67, 64, 60].forEach((n, i) => tono(NOTA(n), t + i * 0.09, 0.22, { vol: 0.14 })),
    victoria: t => { [72, 76, 79, 84].forEach((n, i) => tono(NOTA(n), t + i * 0.1, 0.25, { tipo: 'square', vol: 0.08 })); tono(NOTA(84), t + 0.42, 0.6, { vol: 0.16 }); tono(NOTA(76), t + 0.42, 0.6, { vol: 0.1 }); },
    fallo: t => tono(220, t, 0.45, { tipo: 'sawtooth', vol: 0.07, hasta: 110 }),
    desbloqueo: t => [84, 88, 91, 96].forEach((n, i) => tono(NOTA(n), t + i * 0.05, 0.3, { tipo: 'sine', vol: 0.1 })),
    paso: t => golpe(t, 0.08, 0.12, 2500, gSfx),
  };
  let ultimo = {};
  function sonar(id) {
    if (!pref.sonido || silencio() || !EFECTOS[id]) return;
    const c = audio(); if (!c || c.state !== 'running') return;
    const ahora = performance.now(); if (ultimo[id] && ahora - ultimo[id] < 70) return; ultimo[id] = ahora;
    try { EFECTOS[id](c.currentTime + 0.01); } catch (_) { /* */ }
  }

  // ---------- Música: bucle suave (I–V–vi–IV) con bajo, acordes y ritmo; melodía pentatónica ligera ----------
  const ACORDES = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], PENTA = [72, 74, 76, 79, 81, 84];
  let musTimer = null, proxCompas = 0, compas = 0, semillaMel = 7;
  const azar = () => (semillaMel = (semillaMel * 16807) % 2147483647) / 2147483647;
  function programarCompas(t0) {
    const negra = 60 / 92, A = ACORDES[compas % 4];
    for (const n of A) tono(NOTA(n), t0, negra * 3.8, { tipo: 'sine', vol: 0.05, salida: gMus, ataque: 0.25 });
    tono(NOTA(A[0] - 24), t0, negra * 0.9, { tipo: 'triangle', vol: 0.22, salida: gMus });
    tono(NOTA(A[0] - 24), t0 + negra * 2, negra * 0.9, { tipo: 'triangle', vol: 0.18, salida: gMus });
    for (let i = 0; i < 8; i++) golpe(t0 + i * negra / 2, 0.04, i % 2 ? 0.025 : 0.045, 7000, gMus);
    golpe(t0 + negra, 0.12, 0.08, 1200, gMus); golpe(t0 + negra * 3, 0.12, 0.08, 1200, gMus);
    if (compas % 8 >= 4) for (let i = 0; i < 4; i++) if (azar() < 0.55) tono(NOTA(PENTA[Math.floor(azar() * PENTA.length)]), t0 + i * negra, negra * 0.8, { tipo: 'triangle', vol: 0.06, salida: gMus });
    compas++;
    return t0 + negra * 4;
  }
  function musica(on) {
    if (on && !musTimer) {
      const c = audio(); if (!c) return;
      proxCompas = c.currentTime + 0.1;
      musTimer = setInterval(() => { if (!ctx || ctx.state !== 'running') return; while (proxCompas < ctx.currentTime + 1.2) proxCompas = programarCompas(proxCompas); }, 250);
    } else if (!on && musTimer) { clearInterval(musTimer); musTimer = null; }
  }
  // El navegador solo deja sonar tras un toque: se arranca entonces
  function desbloquear() {
    const c = audio(); if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    if (pref.musica) musica(true);
  }

  // ---------- Vibración corta en móvil ----------
  const vibrar = ms => { try { if (pref.sonido && !silencio() && navigator.vibrate) navigator.vibrate(ms); } catch (_) { /* */ } };

  // ---------- Qué suena según lo que aparece en pantalla ----------
  // Cada pantalla suena una vez aunque se vuelva a pintar (se reconoce por su texto)
  const vistos = new WeakSet(), firmas = {};
  function nuevo(sel, tipo) {
    const e = document.querySelector(sel); if (!e || vistos.has(e)) return null; vistos.add(e);
    const f = (e.className + '|' + e.textContent).slice(0, 160); if (tipo && firmas[tipo] === f) return null; if (tipo) firmas[tipo] = f;
    return e;
  }
  function reaccionar() {
    const fi = nuevo('.pant.fiesta', 'fiesta');
    if (fi) { sonar(/🔓|NUEVO|NEW/i.test((fi.querySelector('.eti') || fi).textContent) ? 'desbloqueo' : 'victoria'); vibrar([20, 40, 20]); }
    const res = nuevo('.pant.res:not(.mj)', 'res');
    if (res) {
      const mal = res.querySelector('.momentoRes.mal, .marcador.derrota'), bien = res.querySelector('.momentoRes.bien, .marcador.victoria');
      const subeN = res.querySelectorAll('.cambios .mas1').length, bajaN = res.querySelectorAll('.cambios .menos1').length;
      sonar(mal ? 'fallo' : bien ? 'victoria' : subeN >= bajaN ? 'sube' : 'baja');
    }
    const mj = nuevo('.pant.mj .nivelRes', 'mj');
    if (mj) { sonar(mj.classList.contains('r-FAIL') ? 'fallo' : 'victoria'); vibrar(mj.classList.contains('r-FAIL') ? 60 : [15, 30, 15]); }
    const pts = document.querySelectorAll('.mjPuntos span'), ult = pts[pts.length - 1];
    if (ult && nuevo('.mjPuntos span:last-child')) sonar(ult.classList.contains('mal') ? 'baja' : 'moneda');
    const din = nuevo('#top .dDelta');
    if (din) { if (din.classList.contains('mas')) { sonar('moneda'); monedas(din); } else sonar('baja'); }
  }
  // Monedas que saltan junto a tu dinero cuando cobras
  function monedas(ancla) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = ancla.getBoundingClientRect();
    for (let i = 0; i < 6; i++) {
      const m = document.createElement('span'); m.className = 'monedaVuela'; m.textContent = '🪙';
      m.style.left = `${r.left + r.width / 2}px`; m.style.top = `${r.top + r.height / 2}px`;
      m.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 120)}px`); m.style.setProperty('--dy', `${Math.round(-40 - Math.random() * 70)}px`);
      m.style.animationDelay = `${i * 40}ms`; document.body.appendChild(m); setTimeout(() => m.remove(), 1100);
    }
  }

  // ---------- Ajustes: sonido, música y nivel de detalle ----------
  function htmlAjustes() {
    const b = (k, ic, n, on) => `<button data-act="vivo" data-v="${k}" class="${on ? 'sel' : ''}" aria-pressed="${on}">${ic} ${n}</button>`;
    return `<div class="idiomas vivoAj" role="group">${b('sonido', pref.sonido ? '🔊' : '🔇', 'Sonido', pref.sonido)}${b('musica', '🎵', 'Música', pref.musica)}${b('detalle', '📖', 'Más detalle', detallado())}</div>`;
  }
  function aplicarModo() { document.body.classList.toggle('visual', !detallado()); }
  const UIX = P2.UIX = P2.UIX || { vistas: {}, acciones: {} };
  UIX.acciones = UIX.acciones || {};
  UIX.acciones.vivo = (S, b, HX) => {
    const k = b.dataset.v;
    if (k === 'sonido') pref.sonido = !pref.sonido;
    else if (k === 'musica') { pref.musica = !pref.musica; desbloquear(); musica(pref.musica); }
    else if (k === 'detalle') { pref.detalle = !detallado(); aplicarModo(); }
    guardarPref(); volumen(); if (pref.sonido) sonar('toque');
    if (HX && HX.render) HX.render(); else if (globalThis.__P2) globalThis.__P2.render();
  };

  // ---------- Enganches ----------
  function enganchar() {
    aplicarModo();
    const raiz = document.body;
    ['pointerdown', 'keydown', 'touchstart'].forEach(ev => raiz.addEventListener(ev, desbloquear, { capture: true, passive: true }));
    raiz.addEventListener('click', e => { const bt = e.target.closest && e.target.closest('button, [role="button"], .op, .resp'); if (bt && !bt.disabled) { sonar('toque'); vibrar(8); } }, { capture: true });
    try { new MutationObserver(() => reaccionar()).observe(raiz, { childList: true, subtree: true }); } catch (_) { /* */ }
    document.addEventListener('visibilitychange', () => { oculto = document.hidden; volumen(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enganchar); else enganchar();

  P2.VIVO = {
    pref, detallado, htmlAjustes, sonar,
    pausa(on) { pausado = !!on; volumen(); },              // anuncios
    silencioExterno(on) { externo = !!on; volumen(); },   // el portal lo pide (CrazyGames, YouTube)
    aplicarModo,
  };
})(globalThis.P2 = globalThis.P2 || {});
