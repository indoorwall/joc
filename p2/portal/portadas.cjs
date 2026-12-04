// Genera las portadas de p2/portal/fichas/ con los personajes del juego. Antes: node p2/build-portal.cjs --plataforma=itch. Uso: node p2/portal/portadas.cjs
let pw; try { pw = require('playwright'); } catch (_) { pw = require('/opt/node22/lib/node_modules/playwright'); }
const path = require('path'), OUT = '/home/user/joc/p2/portal/fichas/';
(async () => {
  const b = await pw.chromium.launch();
  for (const [w, h, nom] of [[1920, 1080, 'cover_1920x1080'], [800, 1200, 'cover_800x1200'], [800, 800, 'cover_800x800'], [630, 500, 'itch_cover_630x500']]) {
    const page = await b.newPage({ viewport: { width: w, height: h } });
    await page.route('**/*', r => (/^file:/.test(r.request().url()) ? r.continue() : r.abort()));
    await page.goto('file://' + path.resolve('/home/user/joc/dist/portales/itch/index.html')); await page.waitForFunction(() => window.P2 && window.P2.avatarSVG && document.querySelector('.op'));
    await page.evaluate(([w, h]) => {
      const P2 = window.P2, base = P2.LOOK_INICIAL;
      const L = (x) => P2.validarLook(Object.assign({}, base, x));
      const s = { p: { energia: 90 }, hitos: { contrato: 1, empresa: 1, inversion2: 1 }, ultimo: { partido: { resultado: 'victoria' } } };
      const av = (x) => P2.avatarSVG(s, L(x), 'cuerpo');
      const port = h > w, sq = h === w, k = Math.min(w, h);
      document.head.insertAdjacentHTML('beforeend', `<style>
        html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;font-family:'Inter',system-ui,sans-serif}
        .cv{position:relative;width:100%;height:100%;background:linear-gradient(115deg,#7cc8ff 0%,#a8dcff 32%,#ffe7a6 66%,#ffb347 100%);overflow:hidden}
        .sun{position:absolute;right:${port ? 8 : 6}%;top:${port ? 4 : 7}%;width:${k * .18}px;height:${k * .18}px;border-radius:50%;background:#fff3a0;box-shadow:0 0 0 ${k * .04}px rgba(255,243,160,.45)}
        .sky{position:absolute;left:0;right:0;bottom:0;height:${port ? 30 : 34}%;display:flex;align-items:flex-end;gap:${k * .012}px;padding:0 3%}
        .sky i{flex:1;background:#5b4fd6;opacity:.25;border-radius:8px 8px 0 0}
        .ground{position:absolute;left:0;right:0;bottom:0;height:${port ? 16 : 18}%;background:linear-gradient(180deg,#5fbf7f,#3e9d63)}
        .pjs{position:absolute;left:0;right:0;bottom:${port ? 9 : 7}%;display:flex;justify-content:center;align-items:flex-end;gap:${k * .03}px}
        .pjs div{width:${k * (port ? .27 : .23)}px;filter:drop-shadow(0 ${k * .012}px 0 rgba(0,0,0,.15))} .pjs div:nth-child(2){width:${k * (port ? .31 : .27)}px} .pjs div:nth-child(3){width:${k * (port ? .3 : .26)}px}
        .pjs svg{width:100%;height:auto;display:block}
        .arrow{font-size:${k * .07}px;color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.15);align-self:center;margin-bottom:${k * .12}px}
        h1{position:absolute;left:0;right:0;top:${port ? 9 : sq ? 7 : 8}%;margin:0 auto;text-align:center;color:#fff;font-weight:900;line-height:.98;letter-spacing:-.02em;
           font-size:${port ? k * .115 : sq ? k * .1 : k * .115}px;text-shadow:0 ${k * .008}px 0 #3b2fb0,0 ${k * .016}px 0 rgba(59,47,176,.35);width:${port ? 92 : 88}%}
        h1 span{display:block;color:#ffd34d}
        .coin{position:absolute;font-size:${k * .07}px}
      </style>`);
      document.body.innerHTML = `<div class="cv"><div class="sun"></div>
        <div class="sky">${[34, 52, 28, 70, 44, 86, 38, 60, 30, 76, 48].map(x => `<i style="height:${x}%"></i>`).join('')}</div><div class="ground"></div>
        <span class="coin" style="left:9%;top:${port ? 52 : sq ? 50 : 45}%">⚽</span><span class="coin" style="right:10%;top:${port ? 50 : sq ? 48 : 46}%">💰</span><span class="coin" style="left:${port ? 46 : 80}%;top:${port ? 44 : sq ? 40 : 34}%">🏆</span>
        <h1>Rookie to Tycoon <span>Pro Life</span></h1>
        <div class="pjs"><div>${av({ ropa: 'sudadera', colorRopa: 'gris' })}</div><div>${av({ ropa: 'equipacion', colorRopa: 'azul' })}</div><div>${av({ ropa: 'traje', pantalon: 'traje', calzado: 'zapatos', gafas: 'sol' })}</div></div></div>`;
    }, [w, h]);
    await page.waitForTimeout(150);
    await page.screenshot({ path: OUT + nom + '.png' });
    await page.close();
  }
  await b.close(); console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
