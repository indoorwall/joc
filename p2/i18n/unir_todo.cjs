// Une todas las traducciones de p2/i18n/lotes/en_*.json en p2/i18n/en.json (sin perder lo que ya hay).
// Las palabras sueltas («palabra@huella»): el valor nunca lleva la huella.
const fs = require('fs'), path = require('path'), D = path.join(__dirname, 'lotes');
const dic = fs.existsSync(path.join(__dirname, 'en.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'en.json'), 'utf8')) : {};
for (const f of fs.readdirSync(D).filter(f => /^en_.*\.json$/.test(f)).sort()) {
  for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')))) {
    if (k in dic && f.startsWith('en_') && !/^en_r/.test(f)) continue;   // primera ronda: ya está (y puede llevar arreglos a mano)
    dic[k] = /@[0-9a-z]+$/.test(k) && /@[0-9a-z]+$/.test(v) && !/\./.test(v) ? v.replace(/@[0-9a-z]+$/, '') : v;
  }
}
fs.writeFileSync(path.join(__dirname, 'en.json'), JSON.stringify(dic, null, 1));
console.log(`en.json: ${Object.keys(dic).length} textos`);
