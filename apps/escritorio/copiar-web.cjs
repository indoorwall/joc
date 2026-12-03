// Copia el juego montado para Steam (dist/portales/steam) a app/
const fs = require('fs'), path = require('path');
const ORIGEN = path.join(__dirname, '..', '..', 'dist', 'portales', 'steam'), DESTINO = path.join(__dirname, 'app');
fs.rmSync(DESTINO, { recursive: true, force: true }); fs.cpSync(ORIGEN, DESTINO, { recursive: true });
console.log('app/ listo');
