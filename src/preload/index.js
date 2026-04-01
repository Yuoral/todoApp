import { contextBridge, ipcRenderer } from 'electron'

const api = {
  ipcRenderer: {
    invoke: (channel, data) => ipcRenderer.invoke(channel, data)
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', api)
  } catch (error) {
    console.error(error)
  }
} else {
  window.electron = api
}
