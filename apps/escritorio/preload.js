// Puente mínimo y seguro entre el juego y Steam
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('steam', { logro: id => ipcRenderer.send('logro', String(id)) });
