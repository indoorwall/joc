/* =====================================================================
   19 · RETENCIÓN (P2.10): motivos para volver y momentos de vídeo que apetecen
   - Mientras no estabas: tus negocios siguen ganando (con límite de horas). Cobrar, o ×2 con un vídeo.
   - Regalo diario con racha de 7 días (el 7.º, un fondo exclusivo). ×2 con un vídeo.
   - Retos de la semana real (3, cambian cada lunes) y cofre si completas los tres.
   - Eventos por fechas (Navidad, Mundial, verano) con cosméticos exclusivos jugando.
   - Caja sorpresa (vídeo, 1 cada 6 semanas) y consejo del agente en las ofertas (vídeo).
   - Récords personales y «reto del día» (misma partida para todos ese día).
   Todo es opcional y nada depende del azar de la partida (s.rng): usa la fecha y un hash.
   El reloj real solo da extras pequeños: la progresión sigue siendo jugar semanas.
   ===================================================================== */
(function (P2) {
  'use strict';
  const { clamp, eur } = P2;
  const HORA = 3600000, DIA = 24 * HORA;
  const h32 = str => { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const fecha = (ms = Date.now()) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const ret = s => (s.retencion && typeof s.retencion === 'object' ? s.retencion : (s.retencion = { visitaMs: null, racha: 0, ultimoRegalo: null, offline: null, retos: null, eventos: {} }));
  // Escala de las recompensas según la etapa (150 € no es lo mismo en el barrio que con empresas)
  const escala = s => (s.negocios.length || s.fase === 'retirado' ? 8 : s.fase === 'club' ? 4 : s.fase === 'amateur' ? 2 : 1);
  const desbloquear = (s, l) => { s.lookDesbloqueos = Array.from(new Set((s.lookDesbloqueos || []).concat(l))); };

  // ---------- Mientras no estabas ----------
  const OFFLINE = { minMin: 20, maxHoras: 8, porHora: 0.06 };   // 6 % del beneficio medio semanal por hora, hasta 8 h (≈ media semana)
  function ingresoHora(s) {
    let b = 0;
    for (const n of s.negocios) b += Math.max(0, P2.beneficioMedio ? P2.beneficioMedio(n) : 0);
    return b * OFFLINE.porHora;
  }
  function revisarOffline(s, ahora = Date.now()) {
    const r = ret(s), antes = r.visitaMs; r.visitaMs = ahora;
    if (!antes || (r.offline && !r.offline.cobrado)) return r.offline && !r.offline.cobrado ? r.offline : null;
    const horas = Math.min(OFFLINE.maxHoras, (ahora - antes) / HORA);
    if (horas * 60 < OFFLINE.minMin) return null;
    const x = Math.round(ingresoHora(s) * horas);
    if (x < 10) return null;
    r.offline = { x, horas: Math.round(horas * 10) / 10, cobrado: false, ms: ahora };
    return r.offline;
  }
  function cobrarOffline(s, doble) {
    const o = ret(s).offline; if (!o || o.cobrado) return 0;
    const x = o.x * (doble ? 2 : 1); o.cobrado = true;
    s.p.dinero += x; s.acum.retirado = (s.acum.retirado || 0) + x;
    P2.anotar(s, '💼', `Mientras no estabas, tus negocios dejaron ${eur(x)}${doble ? ' (×2 con vídeo)' : ''}.`);
    return x;
  }
  const marcarVisita = (s, ahora = Date.now()) => { const r = ret(s); if (!r.offline || r.offline.cobrado) r.visitaMs = ahora; };

  // ---------- Regalo diario con racha ----------
  const REGALOS = [
    { dia: 1, ic: '💶', d: 25 }, { dia: 2, ic: '💶', d: 40 }, { dia: 3, ic: '⚡', d: 50, energia: 10 }, { dia: 4, ic: '💶', d: 75 },
    { dia: 5, ic: '💶', d: 100 }, { dia: 6, ic: '💶', d: 150 }, { dia: 7, ic: '🌟', d: 200, look: ['fondo:constancia'] },
  ];
  function regaloHoy(s, ahora = Date.now()) {
    const r = ret(s), hoy = fecha(ahora); if (r.ultimoRegalo === hoy) return null;
    const ayer = fecha(ahora - DIA), dia = r.ultimoRegalo === ayer ? (r.racha % 7) + 1 : 1;
    const G = REGALOS[dia - 1];
    return Object.assign({}, G, { x: G.d * escala(s), perdida: !!r.ultimoRegalo && r.ultimoRegalo !== ayer && r.racha > 1 });
  }
  function reclamarRegalo(s, doble, ahora = Date.now()) {
    const G = regaloHoy(s, ahora); if (!G) return null;
    const r = ret(s), x = G.x * (doble ? 2 : 1);
    r.ultimoRegalo = fecha(ahora); r.racha = G.dia;
    s.p.dinero += x;
    if (G.energia) s.p.energia = clamp(s.p.energia + G.energia, 0, P2.CFG.energia.max);
    if (G.look) desbloquear(s, G.look);
    return Object.assign({}, G, { x, doble: !!doble });
  }

  // ---------- Retos de la semana real (cambian cada lunes) ----------
  const lunes = (ms = Date.now()) => { const d = new Date(ms); const k = (d.getDay() + 6) % 7; d.setHours(0, 0, 0, 0); return fecha(d.getTime() - k * DIA); };
  const RETOS = [
    { id: 'semanas', ic: '📅', n: m => `Juega ${m} semanas`, meta: () => 12 },
    { id: 'victorias', ic: '⚽', n: m => `Gana ${m} partidos`, meta: () => 3, cond: s => !!s.contrato },
    { id: 'decisiones', ic: '🤔', n: m => `Toma ${m} decisiones`, meta: () => 5 },
    { id: 'momentos', ic: '🎮', n: m => `Juega ${m} momentos clave`, meta: () => 2, cond: s => !!s.temporada },
    { id: 'ahorro', ic: '🏦', n: m => `Llega a ${eur(m)} ahorrados`, meta: s => 500 * escala(s), dinero: true },
    { id: 'entreno', ic: '🏋️', n: m => `Entrena ${m} semanas`, meta: () => 4 },
  ];
  function retos(s, ahora = Date.now()) {
    const r = ret(s), sem = lunes(ahora);
    if (!r.retos || r.retos.semana !== sem) {
      const disp = RETOS.filter(R => !R.cond || R.cond(s)), l = [];
      let h = h32(`${s.seed}|${sem}`);
      while (l.length < 3 && disp.length) { const R = disp.splice(h % disp.length, 1)[0]; l.push({ id: R.id, meta: R.meta(s), prog: 0, hecho: false }); h = h32(h + 'x'); }
      r.retos = { semana: sem, lista: l, cofre: false };
    }
    return r.retos;
  }
  function sumarReto(s, id, n = 1, R) {
    const L = retos(s); let nuevo = false;
    for (const x of L.lista) if (x.id === id && !x.hecho) { x.prog = Math.min(x.meta, x.prog + n); if (x.prog >= x.meta) { x.hecho = true; nuevo = true; premioReto(s, x, R); } }
    if (nuevo && !L.cofre && L.lista.every(x => x.hecho)) { L.cofre = true; const P = cajaSorpresa(s); R && R.lineas.push(['🎁', `¡Retos de la semana completados! Cofre: ${P ? `${P.ic} ${P.n}` : `+${eur(300 * escala(s))}`}.`, 'bien']); if (!P) s.p.dinero += 300 * escala(s); }
  }
  function premioReto(s, x, R) { const d = 80 * escala(s); s.p.dinero += d; const D = RETOS.find(y => y.id === x.id); R && R.lineas.push(['🎯', `Reto de la semana cumplido: ${D.n(x.meta)} (+${eur(d)}).`, 'bien']); }
  function retosTrasSemana(s, accion, R) {
    if (!R) return;
    sumarReto(s, 'semanas', 1, R);
    if (['entrenar', 'entrenoExtra', 'tecnica', 'gimnasio'].includes(accion)) sumarReto(s, 'entreno', 1, R);
    if (R.partido && R.partido.resultado === 'victoria') sumarReto(s, 'victorias', 1, R);
    if (R.minijuego || R.momento) sumarReto(s, 'momentos', 1, R);
    const A = retos(s).lista.find(x => x.id === 'ahorro'); if (A && !A.hecho) { A.prog = Math.min(A.meta, Math.max(A.prog, Math.round(s.p.dinero + (P2.valorAhorro ? P2.valorAhorro(s) : 0)))); if (A.prog >= A.meta) sumarReto(s, 'ahorro', 0, R); }
  }

  // ---------- Eventos de temporada (por fechas reales) ----------
  const EVENTOS = [
    { id: 'navidad', ic: '🎄', n: 'Navidad en el barrio', desde: '12-01', hasta: '01-06', meta: 8, look: ['cabeza:gorroNavidad', 'fondo:navidad'], premio: 'Gorro de Navidad y fondo nevado' },
    { id: 'mundial', ic: '🌍', n: 'Fiebre mundialista', desde: '06-10', hasta: '07-20', meta: 8, look: ['fondo:mundial'], premio: 'Fondo mundialista' },
    { id: 'verano', ic: '🏖️', n: 'Verano en la playa', desde: '07-21', hasta: '08-31', meta: 8, look: ['fondo:verano'], premio: 'Fondo de playa' },
  ];
  function eventoActivo(ahora = Date.now()) {
    const d = new Date(ahora), md = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return EVENTOS.find(E => (E.desde <= E.hasta ? md >= E.desde && md <= E.hasta : md >= E.desde || md <= E.hasta)) || null;
  }
  function eventoTrasSemana(s, R, ahora = Date.now()) {
    const E = eventoActivo(ahora); if (!E) return;
    const r = ret(s), clave = `${E.id}-${new Date(ahora).getFullYear() - (E.desde > E.hasta && new Date(ahora).getMonth() < 6 ? 1 : 0)}`;
    const e = r.eventos[clave] = r.eventos[clave] || { prog: 0, hecho: false };
    if (e.hecho) return;
    e.prog++;
    if (e.prog >= E.meta) { e.hecho = true; desbloquear(s, E.look); R && R.lineas.push([E.ic, `¡Evento «${E.n}» completado! Desbloqueas: ${E.premio}.`, 'bien']); P2.anotar(s, E.ic, `Evento «${E.n}»: ${E.premio}.`); }
  }
  const estadoEvento = (s, ahora = Date.now()) => { const E = eventoActivo(ahora); if (!E) return null; const r = ret(s); const k = Object.keys(r.eventos).find(x => x.startsWith(E.id + '-') && x.endsWith(String(new Date(ahora).getFullYear() - (E.desde > E.hasta && new Date(ahora).getMonth() < 6 ? 1 : 0)))); return { E, e: (k && r.eventos[k]) || { prog: 0, hecho: false } }; };

  // ---------- Caja sorpresa: una prenda o accesorio de la Tienda que aún no tienes ----------
  function cajaSorpresa(s) {
    const l = P2.PRODUCTOS.filter(P => P.look && !P.consumible && !P.proximamente && P.precio > 0 && P.precio <= 400 && !P2.posee(s, P.id) && !P2.bloqueoProducto(s, P, true));
    if (!l.length) return null;
    const P = l[h32(`${s.seed}|caja|${s.semana}|${(s.inventario || []).length}`) % l.length];
    const precio = P2.precioPara(s, P), gasto = (s.acum && s.acum.compras) || 0;
    s.p.dinero += precio; P2.comprar(s, P.id); s.acum.compras = gasto;   // es un regalo: no cuenta como gasto
    return P;
  }

  // ---------- Consejo del agente: qué oferta te conviene más a largo plazo (no decide por ti) ----------
  function consejoAgente(s) {
    const ev = s.pendiente; if (!ev || ev.tipo !== 'ofertas') return null;
    const l = ev.ofertas.filter(id => P2.OFERTAS[id]).map(id => { const O = P2.OFERTAS[id], d = P2.desgloseOferta(s, id); return { id, O, p: d.total + (O.entreno - 1) * 4000 + (O.exposicion - 1) * 2500 + O.techoNivel * 40 }; });
    if (l.length < 2) return null;
    l.sort((a, b) => b.p - a.p);
    const M = l[0].O, por = M.entreno >= 1.3 ? 'entrenas mucho mejor y te verán más: a la larga cobrarás más' : M.sueldo >= 250 ? 'es el dinero más seguro ahora' : 'es el mejor equilibrio entre dinero y carrera';
    return { id: l[0].id, n: M.n, por };
  }

  // ---------- Récords personales (en este dispositivo) y reto del día ----------
  const CLAVE_REC = 'dban_records';
  const leerRec = () => { try { return JSON.parse(localStorage.getItem(CLAVE_REC) || '{}') || {}; } catch (_) { return {}; } };
  function revisarRecords(s) {
    const r = leerRec(), pat = P2.patrimonio(s); let cambio = [];
    const mejor = (k, v, menor) => { if (v == null) return; if (r[k] == null || (menor ? v < r[k] : v > r[k])) { r[k] = v; cambio.push(k); } };
    mejor('patrimonio', pat);
    if (s.semana >= 52) mejor('patrimonio52', s.historiaPat52 != null ? s.historiaPat52 : (s.historiaPat52 = pat));
    if (pat >= 1e6 && !s.millonSemana) s.millonSemana = s.semana;
    mejor('semanasMillon', s.millonSemana || null, true);
    mejor('titulos', (s.trofeos || []).length);
    const rd = s.retoDia; if (rd && s.semana >= 30 && !rd.puntuado) { rd.puntuado = true; rd.puntos = pat; const k = 'retoDia_' + rd.fecha; mejor(k, pat); }
    try { localStorage.setItem(CLAVE_REC, JSON.stringify(r)); } catch (_) { /* */ }
    return cambio;
  }
  const semillaDia = (ahora = Date.now()) => (h32('reto|' + fecha(ahora)) % 2147483647) || 1;

  // ---------- Enganches en la semana y en las decisiones ----------
  const jugar = P2.jugarSemana;
  P2.jugarSemana = function (s, accion, opc) {
    const R = jugar.apply(this, arguments);
    if (R && P2.TIEMPO_REAL) {   // las simulaciones (bots) no usan el reloj real
      const d0 = s.p.dinero;
      try { retosTrasSemana(s, accion, R); eventoTrasSemana(s, R); revisarRecords(s); } catch (_) { /* nunca rompe la semana */ }
      // Lo que dan los retos entra también en «Tu bolsillo», para que su saldo cuadre con el de arriba
      const d = Math.round(s.p.dinero - d0), B = R.bolsillo;
      if (d && B) { B.movs.push(['🎯 Retos de la semana', d]); if (d > 0) B.entra += d; else B.sale -= d; B.saldo = Math.round(s.p.dinero);
        const h = (s.bolsilloHist || [])[s.bolsilloHist.length - 1]; if (h && h.semana === B.semana) { h.entra = Math.round(B.entra); h.sale = Math.round(B.sale); h.saldo = B.saldo; } }
    }
    return R;
  };
  const decidir = P2.resolverDecision;
  P2.resolverDecision = function (s, id) { const r = decidir.apply(this, arguments); if (r && P2.TIEMPO_REAL) { try { sumarReto(s, 'decisiones', 1, { lineas: r.lineas || (r.lineas = []) }); } catch (_) { /* */ } } return r; };   // si completa un reto, se cuenta en la pantalla de la decisión

  Object.assign(P2, { RETENCION: { OFFLINE, REGALOS, RETOS, EVENTOS }, ret, fechaDia: fecha, ingresoHora, revisarOffline, cobrarOffline, marcarVisita, regaloHoy, reclamarRegalo, retos, sumarReto,
    eventoActivo, estadoEvento, cajaSorpresa, consejoAgente, leerRecords: leerRec, revisarRecords, semillaDia, escalaPremios: escala });
})(globalThis.P2 = globalThis.P2 || {});
