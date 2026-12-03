// Copia el juego montado para la app (dist/portales/app) a www/ y añade la configuración (config.js)
const fs = require('fs'), path = require('path');
const ORIGEN = path.join(__dirname, '..', '..', 'dist', 'portales', 'app'), DESTINO = path.join(__dirname, 'www');
fs.rmSync(DESTINO, { recursive: true, force: true });
fs.cpSync(ORIGEN, DESTINO, { recursive: true });
const cfg = fs.existsSync(path.join(__dirname, 'config.js')) ? 'config.js' : 'config.ejemplo.js';
fs.copyFileSync(path.join(__dirname, cfg), path.join(DESTINO, 'config.js'));
const html = path.join(DESTINO, 'index.html');
fs.writeFileSync(html, fs.readFileSync(html, 'utf8').replace('<head>', '<head>\n<script src="config.js"></script>'));
console.log(`www/ listo (configuración: ${cfg})`);
