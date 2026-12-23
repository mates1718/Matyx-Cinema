const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('kino',{
 data:args=>ipcRenderer.invoke("data",args),
 detail:u=>ipcRenderer.invoke("detail",u),
 catalog:(...args)=>ipcRenderer.invoke('catalog',...args),
 action:(...args)=>ipcRenderer.send('action',...args),
 status:fn=>ipcRenderer.on('status',(_,s)=>fn(s))
})