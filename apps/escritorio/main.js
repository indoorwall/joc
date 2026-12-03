// Ventana del juego para Steam. La página no tiene acceso a Node: solo a window.steam.logro (preload.js)
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
let steam = null;
try { const sw = require('steamworks.js'); sw.init(); steam = sw; } catch (e) { console.log('Steam no disponible (¿estás fuera de Steam?):', e.message); }   // usa steam_appid.txt
function ventana() {
  const w = new BrowserWindow({ width: 480, height: 900, minWidth: 360, minHeight: 640, backgroundColor: '#dff0ff', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  w.loadFile(path.join(__dirname, 'app', 'index.html'));
}
// Logros: el juego avisa al conseguir un hito; aquí se activa en Steam (si existe en Steamworks con ese nombre)
ipcMain.on('logro', (_, id) => { try { if (steam && steam.achievement && /^HITO_[A-Z0-9_]+$/.test(id)) steam.achievement.activate(id); } catch (_) { /* */ } });
app.whenReady().then(ventana);
app.on('window-all-closed', () => app.quit());
try { if (steam && steam.electronEnableSteamOverlay) steam.electronEnableSteamOverlay(); } catch (_) { /* */ }
