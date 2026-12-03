// node unir2.cjs <lengua> <N> parte1.json [...] → <lengua>_<N>.json (a partir de <lengua>_lote_<N>.json)
const fs = require('fs'), path = require('path');
const [L, N, ...partes] = process.argv.slice(2);
const lote = JSON.parse(fs.readFileSync(path.join(__dirname, `${L}_lote_${N}.json`), 'utf8'));
const vals = partes.flatMap(p => JSON.parse(fs.readFileSync(p, 'utf8')));
if (vals.length !== lote.length) { console.log(`Hay ${vals.length} traducciones y el lote tiene ${lote.length}`); process.exit(1); }
const o = {}; lote.forEach((x, i) => { o[x.k] = vals[i]; });
fs.writeFileSync(path.join(__dirname, `${L}_${N}.json`), JSON.stringify(o, null, 1));
console.log(`${L}_${N}.json: ${lote.length} textos`);
