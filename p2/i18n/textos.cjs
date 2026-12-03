// Textos del juego para traducir: los localiza en p2/src con el analizador de TypeScript (sin tocar el código)
// y los sustituye al montar otra lengua. Una sola fuente: el castellano vive en el código; cada lengua, en p2/i18n/<lengua>.json.
//   node p2/i18n/textos.cjs extraer        → p2/i18n/segmentos.json (lo que hay que traducir, con contexto)
//   node p2/i18n/textos.cjs faltan en      → cuántos textos faltan en en.json
// Clave de cada texto: el propio texto (los textos iguales se traducen igual en todo el juego). Las palabras sueltas
// en minúscula solo cuentan cuando el contexto dice que se ven (condicional, concatenación o propiedad de texto),
// porque muchas son identificadores ('semana', 'futbol'…) y esos no se traducen nunca.
const fs = require('fs'), path = require('path');
let ts; try { ts = require('typescript'); } catch (_) { ts = require('/opt/node22/lib/node_modules/typescript'); }
const SRC = path.join(__dirname, '..', 'src');
const PROPS_TEXTO = new Set(['n', 't', 'd', 'txt', 'texto', 'titulo', 'ventaja', 'coste', 'riesgo', 'corto', 'lema', 'nombre', 'label', 'desc', 'descripcion', 'abre', 'obligacion', 'msg', 'que', 'pros', 'contras', 'eti', 'rol', 'unidad', 'audiencia', 'pista', 'ayuda', 'frase', 'aviso', 'consejo', 'nota']);
const K = ts.SyntaxKind;
// Clases CSS que existen de verdad: «btn w full» es marcado; «nueva ropa para tu personaje» es texto
const CLASES = new Set((fs.readFileSync(path.join(SRC, 'estilo.css'), 'utf8').match(/\.[a-zA-Z][\w-]*/g) || []).map(x => x.slice(1)));
// Nombres de propiedad que guardan identificadores (nunca texto)
const PROPS_ID = new Set(['id', 'tipo', 'fase', 'fases', 'cat', 'slot', 'rel', 'ambito', 'act', 'v', 'k', 'key', 'clave', 'oferta', 'club', 'liga', 'deporte', 'especialidad', 'formato', 'tier', 'rareza', 'efecto', 'origen', 'estado', 'vista', 'tab', 'paso', 'grupo', 'req', 'hito', 'sku', 'ent', 'entitlement', 'motor', 'juego', 'cls', 'clase', 'color', 'c1', 'c2', 'skin', 'pose', 'look', 'capa', 'momento', 'momentoOferta', 'categoria', 'via', 'objetivo', 'mov', 'resultado', 'rol', 'tags', 'cond', 'superficie', 'estilo', 'tiro']);
const LLAMADAS_ID = /(^|\.)(ir|irA|tieneHito|tieneEnt|includes|indexOf|getItem|setItem|removeItem|querySelector|querySelectorAll|closest|matches|has|get|tele|teleMon|test|replace|split|startsWith|endsWith|producto|persona|valorRel|cambiarRel|equipado|posee|addEventListener|contains|add|remove|toggle|getElementById|createElement|conseguirHito|encolar|programar|prog|momentoMon|recordarClub|etiquetarSemana|activarDeporte|deporteDe|tipoDe|decoDe|bloqueoDeco|lookPack|PACKS|DECOR|find|filter|some|every|seccionesVisibles|setAttribute|getAttribute|dataset|bloqueoRewarded|ofrecidoRewarded|pedirRewarded|rwBtn|celebrar|marcaDinero|mudarse|moverAhorro|elegirAgente|cambiarAgente|dejarEmpleo|finiquito|azarFijo|h32|elige|hashMj)$/;
const soloMarcado = t => t.replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ');
// ¿Tiene lenguaje natural? (no solo marcado, clases, rutas, colores o números)
function esTexto(t) {
  const x = soloMarcado(t);
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]{2}/.test(x)) return false;
  if (/^\s*[\w\-.\/:#%,()]*\s*$/.test(x) && !/[áéíóúñ¿¡]/i.test(x) && !/^[A-ZÁÉÍÓÚ][a-záéíóúñ]+$/.test(x.trim())) return 'palabra';
  if (/^[#\w\s\-.,:;%()]+$/.test(x) && /[:;]\s*[\w#.-]+;?/.test(x) && /(px|rem|%|#[0-9a-f]{3})/i.test(x)) return false;   // CSS
  if (/^[\w\s-]+$/.test(x) && x.trim().split(/\s+/).every(w => CLASES.has(w) || /^[a-z]{1,4}\d*$/.test(w) && !/^(de|en|el|la|los|las|un|una|y|o|a|al|del|con|por|para|tu|tus|su|sus|mi|mis|ya|no|si|que|más|sin)$/.test(w))) return 'clases';   // «btn w full»: puede ser texto o clases
  return true;
}
function contextoVisible(node) {
  const p = node.parent;
  if (!p) return false;
  const k = node.kind;
  if (k === K.TemplateHead || k === K.TemplateMiddle || k === K.TemplateTail) return true;   // trozo de una plantilla: casi siempre se ve
  if (p.kind === K.BinaryExpression && [K.EqualsEqualsEqualsToken, K.ExclamationEqualsEqualsToken, K.EqualsEqualsToken, K.ExclamationEqualsToken, K.InKeyword].includes(p.operatorToken.kind)) return false;
  if (p.kind === K.CaseClause || p.kind === K.ElementAccessExpression) return false;
  if (p.kind === K.PropertyAssignment && p.initializer === node) return !PROPS_ID.has(p.name.getText());
  if (p.kind === K.CallExpression && p.arguments.includes(node)) return !LLAMADAS_ID.test(p.expression.getText());
  if (p.kind === K.ArrayLiteralExpression) { const q = p.parent; return !(q && q.kind === K.PropertyAssignment && PROPS_ID.has(q.name.getText())) && !(q && q.kind === K.CallExpression && LLAMADAS_ID.test(q.expression.getText())); }
  if (p.kind === K.ReturnStatement || p.kind === K.ArrowFunction) return true;
  if (p.kind === K.ConditionalExpression && (p.whenTrue === node || p.whenFalse === node)) return true;
  if (p.kind === K.BinaryExpression && p.operatorToken.kind === K.PlusToken) return true;
  if (p.kind === K.PropertyAssignment && p.initializer === node && PROPS_TEXTO.has(p.name.getText())) return true;
  if (p.kind === K.ArrayLiteralExpression && p.parent && p.parent.kind === K.PropertyAssignment && PROPS_TEXTO.has(p.parent.name.getText())) return true;
  return false;
}
// Recorre un archivo: devuelve [{ k, t, ini, fin, tipo, delim }] con las posiciones exactas del contenido
function segmentos(archivo, src) {
  const sf = ts.createSourceFile(archivo, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS), out = [];
  const visit = node => {
    const k = node.kind;
    if (k === K.StringLiteral || k === K.NoSubstitutionTemplateLiteral || k === K.TemplateHead || k === K.TemplateMiddle || k === K.TemplateTail) {
      const raw = node.getText(sf), ini = node.getStart(sf);
      const abre = k === K.TemplateMiddle || k === K.TemplateTail ? 1 : 1, cierra = k === K.TemplateHead || k === K.TemplateMiddle ? 2 : 1;
      const cont = raw.slice(abre, raw.length - cierra), t = node.text;
      const p = node.parent, req = p && p.kind === K.CallExpression && /require|toLocale/.test(p.expression.getText(sf));
      const clase = esTexto(t);
      let incl = !!clase && !req && t !== 'use strict';
      if (clase === 'palabra' || clase === 'clases') incl = clase === 'palabra' ? /[a-záéíóúñ]{2}/i.test(t) && contextoVisible(node) : contextoVisible(node);
      const porLinea = clase === 'palabra' || clase === 'clases';   // ¿texto o identificador? se decide en cada sitio
      if (incl) out.push({ k: porLinea ? `${t}@${hashLinea(src, ini)}` : t, t, ini: ini + abre, fin: ini + abre + cont.length, tipo: k === K.StringLiteral ? 'str' : 'tpl', delim: raw[0], linea: sf.getLineAndCharacterOfPosition(ini).line + 1 });
    } else if (k === K.RegularExpressionLiteral) {
      const raw = node.getText(sf);
      if ((/[áéíóúñ]|[A-ZÁÉÍÓÚ][a-záéíóúñ]{2}|\b[a-z]{4,}\s[a-z]{3,}/.test(raw) || /Te faltan| semana /.test(raw)) && !/^\/\^cu\(/.test(raw)) out.push({ k: 'RE:' + raw, t: raw, ini: node.getStart(sf), fin: node.getEnd(), tipo: 're', delim: '/', linea: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1 });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}
// Huella de la línea (sin espacios a los lados): las palabras sueltas se traducen por sitio, no en todo el juego
function hashLinea(src, pos) {
  const a = src.lastIndexOf('\n', pos) + 1, b = src.indexOf('\n', pos), l = src.slice(a, b < 0 ? src.length : b).trim();
  let h = 2166136261; for (const c of l) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36);
}
// Escapa una traducción para el tipo de literal
function escapar(x, seg) {
  if (seg.tipo === 're') return x;
  let y = x.replace(/\\/g, '\\\\');
  if (seg.tipo === 'tpl') return y.replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
  return y.replace(new RegExp(seg.delim, 'g'), '\\' + seg.delim).replace(/\n/g, '\\n');
}
// Traduce el código de un archivo con un diccionario { castellano: traducción }
function traducir(archivo, src, dic, faltan) {
  const segs = segmentos(archivo, src).sort((a, b) => b.ini - a.ini);
  let out = src;
  for (const s of segs) {
    const tr = dic[s.k];
    if (tr == null) { if (faltan) faltan.push(s); continue; }
    if (tr === s.t) continue;
    out = out.slice(0, s.ini) + (s.tipo === 're' ? tr : escapar(tr, s)) + out.slice(s.fin);
  }
  return out;
}
function archivos() { return fs.readdirSync(SRC).filter(f => /^\d\d_.*\.js$/.test(f)).sort(); }
function extraer() {
  const todos = new Map();
  for (const f of archivos()) {
    const src = fs.readFileSync(path.join(SRC, f), 'utf8'), lineas = src.split('\n');
    for (const s of segmentos(f, src)) {
      if (!todos.has(s.k)) todos.set(s.k, { k: s.k, tipo: s.tipo, donde: [], ctx: lineas[s.linea - 1].trim().slice(0, 260) });
      const x = todos.get(s.k); if (x.donde.length < 3) x.donde.push(`${f}:${s.linea}`);
    }
  }
  return [...todos.values()];
}
module.exports = { segmentos, traducir, extraer, archivos, escapar };
if (require.main === module) {
  const [cmd, lengua] = process.argv.slice(2);
  if (cmd === 'extraer') { const l = extraer(); fs.writeFileSync(path.join(__dirname, 'segmentos.json'), JSON.stringify(l, null, 1)); console.log(`${l.length} textos → p2/i18n/segmentos.json`); }
  else if (cmd === 'faltan') {
    const dic = JSON.parse(fs.readFileSync(path.join(__dirname, `${lengua}.json`), 'utf8')), l = extraer().filter(x => dic[x.k] == null);
    console.log(`${l.length} textos sin traducir`); for (const x of l.slice(0, 40)) console.log(' ·', x.donde[0], JSON.stringify(x.k).slice(0, 90));
  } else console.log('Uso: node p2/i18n/textos.cjs extraer | faltan <lengua>');
}
