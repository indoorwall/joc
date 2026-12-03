// Une traducciones escritas por orden: node unir.cjs <N> parte1.json [parte2.json ...]
// Cada parte es un array JSON de textos en inglés, en el mismo orden que lote_<N>.json. Escribe en_<N>.json.
const fs = require('fs'), path = require('path');
const [N, ...partes] = process.argv.slice(2);
const lote = JSON.parse(fs.readFileSync(path.join(__dirname, `lote_${N}.json`), 'utf8'));
const vals = partes.flatMap(p => JSON.parse(fs.readFileSync(p, 'utf8')));
if (vals.length !== lote.length) { console.log(`Hay ${vals.length} traducciones y el lote tiene ${lote.length}`); process.exit(1); }
const o = {}; lote.forEach((x, i) => { o[x.k] = vals[i]; });
fs.writeFileSync(path.join(__dirname, `en_${N}.json`), JSON.stringify(o, null, 1));
console.log(`en_${N}.json: ${lote.length} textos`);
