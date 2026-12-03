// Une los lotes de una lengua: node p2/i18n/unir_lengua.cjs pt → p2/i18n/pt.json (las palabras sueltas sin huella)
const fs = require('fs'), path = require('path'), D = path.join(__dirname, 'lotes');
const L = process.argv[2];
const f = path.join(__dirname, `${L}.json`), dic = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
let n = 0;
for (const x of fs.readdirSync(D).filter(x => new RegExp(`^${L}_\\d+\\.json$`).test(x)).sort()) {
  for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(D, x), 'utf8')))) { dic[k] = /@[0-9a-z]+$/.test(k) && /@[0-9a-z]+$/.test(v) && !/\./.test(v) ? v.replace(/@[0-9a-z]+$/, '') : v; n++; }
}
fs.writeFileSync(f, JSON.stringify(dic, null, 1));
console.log(`${L}.json: ${Object.keys(dic).length} textos (${n} de los lotes)`);
