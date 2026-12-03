// Valida una traducción: node p2/i18n/validar.cjs <lote.json> <traduccion.json>
// Comprueba: todas las claves; marcado idéntico (etiquetas, clases, data-*, estilos); espacios de los bordes; sin ${ ni saltos nuevos.
const fs = require('fs');
const [lotePath, trPath] = process.argv.slice(2);
const lote = JSON.parse(fs.readFileSync(lotePath, 'utf8')), tr = JSON.parse(fs.readFileSync(trPath, 'utf8'));
const errores = [];
const marcado = t => (t.match(/<\/?[a-zA-Z][^>]*>/g) || []).map(x => x.replace(/\s(aria-label|title|placeholder|alt)="[^"]*"/g, ' $1=""'));
const bordes = t => [t.match(/^\s*/)[0], t.match(/\s*$/)[0]];
for (const { k } of lote) {
  if (!(k in tr)) { errores.push(`FALTA: ${JSON.stringify(k).slice(0, 80)}`); continue; }
  const v = tr[k];
  if (typeof v !== 'string') { errores.push(`NO ES TEXTO: ${k.slice(0, 60)}`); continue; }
  const a = marcado(k), b = marcado(v);
  if (JSON.stringify(a) !== JSON.stringify(b)) errores.push(`MARCADO DISTINTO: ${JSON.stringify(k).slice(0, 90)}\n   → ${JSON.stringify(v).slice(0, 90)}`);
  const [i1, f1] = bordes(k.includes('@') ? k.slice(0, k.lastIndexOf('@')) : k), [i2, f2] = bordes(v);   // palabras sueltas: la clave lleva «@huella»
  if (i1 !== i2 || f1 !== f2) errores.push(`ESPACIOS DE LOS BORDES: ${JSON.stringify(k).slice(0, 60)} → ${JSON.stringify(v).slice(0, 60)}`);
  if (v.includes('${')) errores.push(`CONTIENE \${: ${k.slice(0, 60)}`);
  if ((v.match(/\n/g) || []).length !== (k.match(/\n/g) || []).length) errores.push(`SALTOS DE LÍNEA: ${k.slice(0, 60)}`);
  if (/^[\w\-]+$/.test(k) && /@/.test(k) === false && k.trim() && v !== k && /^[a-z0-9-]+( [a-z0-9-]+)*$/.test(k) && k.includes(' ')) errores.push(`¿CLASES TRADUCIDAS?: ${k} → ${v}`);
}
const sobran = Object.keys(tr).filter(k => !lote.some(x => x.k === k));
if (sobran.length) errores.push(`CLAVES QUE NO ESTÁN EN EL LOTE: ${sobran.length} (p. ej. ${JSON.stringify(sobran[0]).slice(0, 60)})`);
console.log(errores.length ? errores.join('\n') : `OK: ${lote.length} textos`);
process.exit(errores.length ? 1 : 0);
