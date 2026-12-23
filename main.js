const {app,BrowserWindow,WebContentsView,ipcMain,net,session}=require('electron')
const path=require('node:path')
let win,view,expanded=false,restoreBounds
function expand(on){
 if(on===expanded)return
 wake()
 expanded=on
 if(on){
  restoreBounds=win.getBounds()
  win.setFullScreen(true)
  setTimeout(()=>{
   if(expanded&&!win.isDestroyed()&&!win.isFullScreen()){
    const display=require('electron').screen.getDisplayMatching(win.getBounds())
    if(display.bounds.width>=960&&display.bounds.height>=620)win.setBounds(display.bounds);resize()
   }
  },450)
 }else{
  const fallback=!win.isFullScreen()
  win.setFullScreen(false)
  if(fallback&&restoreBounds)win.setBounds(restoreBounds)
  restoreBounds=null
 }
 resize()
}
const trusted=u=>{try{return /^https:\/\/(www\.|serialy\.)?bombuj\.si\//.test(u)}catch{return false}}
function resize(){
 if(!view)return
 const [width,h]=win.getContentSize(), y=unframed?0:68
 view.setBounds({x:0,y,width,height:Math.max(1,h-y-(y?106:0))})
}
function closeVideo(silent=false){
 if(!view)return
 const v=view;view=null
 win.contentView.removeChildView(v)
 v.webContents.close({waitForBeforeUnload:false})
 expand(false)
 if(!silent)win.webContents.send('status','closed')
 win.webContents.focus()
}
function play(url){
 if(!trusted(url)||!/^\/(serial\/)?prehravace_final\/[a-z0-9_]+\.php$/.test(new URL(url).pathname))return
 closeVideo(true);unframed=false;lastMove=Date.now()
 const v=view=new WebContentsView({webPreferences:{partition:'persist:bombuj',sandbox:true,contextIsolation:true,nodeIntegration:false}})
 const w=v.webContents;v.setBackgroundColor('#07080c');controls(v)
 w.setWindowOpenHandler(()=>({action:'deny'}))
 for(const event of ['will-navigate','will-redirect'])w.on(event,(e,url)=>{if(e.isMainFrame!==false&&(event==='will-navigate'||!trusted(e.url||url)))e.preventDefault()})
 w.on('before-input-event',(e,i)=>{
 if(i.type!=='keyDown'||i.isAutoRepeat)return
 if(i.key==='F11'||(i.code==='KeyF'&&!v.original)){e.preventDefault();wake();expand(!expanded)}
 if(i.key==="Escape"&&expanded){wake();expand(false);return}
 if(i.key==='Escape'&&!expanded&&!i.isAutoRepeat&&!w.isDestroyed()&&!htmlFull)closeVideo()
 })
 let htmlFull=false
 w.on('enter-html-full-screen',()=>{htmlFull=true;resize()})
 w.on('leave-html-full-screen',()=>{htmlFull=false;resize()})
 w.on('did-fail-load',(_,code,msg,u,main)=>{if(main&&code!==-3&&view===v)win.webContents.send('status','error')})
 win.contentView.addChildView(v);resize();w.focus()
 w.loadURL(url).catch(()=>{})
}
app.whenReady().then(()=>{
 for(const s of [session.defaultSession,session.fromPartition('persist:bombuj')]){
 s.setPermissionRequestHandler((wc,p,cb)=>cb(p==='fullscreen'))
 s.setPermissionCheckHandler((wc,p)=>p==='fullscreen')
 s.on('will-download',e=>e.preventDefault())
 }
 win=new BrowserWindow({width:1400,height:910,minWidth:960,minHeight:620,backgroundColor:'#0a0b10',autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'pre.js'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
 win.removeMenu()
 win.on('leave-full-screen',()=>{expanded=false;unframed=false;resize()})
 require('./catalog')(win)
 win.webContents.on('before-input-event',(e,i)=>{
  if(!view||i.type!=='keyDown'||i.isAutoRepeat)return
  if(i.key==='F11'||i.key==='Escape'){
   e.preventDefault();wake()
   if(i.key==='F11')expand(!expanded)
   else if(expanded)expand(false)
   else closeVideo()
  }
 })
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 for(const ev of ['resize','enter-full-screen','leave-full-screen'])win.on(ev,resize)
 ipcMain.handle('detail',async(e,u)=>{
 if(e.sender!==win.webContents||!trusted(u)||!/^\/(online-film-|serial[-/]|epizody\/ajax2.php\?|prehravace_ajax.php\?)/.test(new URL(u).pathname+new URL(u).search))throw Error('URL')
 const res=await net.fetch(u,{signal:AbortSignal.timeout(16000)})
 if(!res.ok)throw Error('HTTP '+res.status)
 return res.text()
 })
 ipcMain.handle('catalog',async(e,kind,n=1,q='',g='',p='')=>{
 if(e.sender!==win.webContents||!['home','films','series'].includes(kind))return
 const base=kind==='series'?'https://serialy.bombuj.si/':'https://www.bombuj.si/'
 const url=p?base+'zanre/index2.php?page='+n+'&query='+encodeURIComponent(p):g?base+'zanre/obr/index.php?page='+n+'&sort=id&title=1&zaner='+encodeURIComponent(g):base+(q?'4154q37rpc4dsvbp.php':kind==='series'?'':kind==='home'?'uvod.php':'zanre/obr/all.php?page='+Math.max(1,parseInt(n)||1)+'&sort=id&title=1&zaner=all')
 const res=await net.fetch(url,{signal:AbortSignal.timeout(16000),...q?{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({queryString:q.slice(0,100)}).toString()}:{} })
 if(!res.ok)throw Error('HTTP '+res.status)
 return res.text()
 })
 ipcMain.on('action',(e,a,u)=>{
 if(e.sender!==win.webContents)return
 if(a==='wake')wake()
 if(a==='mode'&&view){view.original=!!u;wake()}
 if(a==='media'&&Array.isArray(u))view?.control(u[0],u[1])
 if(a==='play')play(u)
 if(a==='exit')closeVideo()
 if(a==='reload')view?.webContents.reload()
 if(a==='back'&&view?.webContents.navigationHistory.canGoBack())view.webContents.navigationHistory.goBack()
 if(a==='full'&&view){view.webContents.focus();wake();expand(!expanded)}
 })
 win.loadFile('index.html')
})
app.on('window-all-closed',()=>app.quit())


let unframed=false, lastMove=0
function wake(){
 lastMove=Date.now()
 if(unframed){unframed=false;resize()}
}
const blockedHosts='doubleclick.net googlesyndication.com googleadservices.com adservice.google.com popads.net popcash.net adsterra.com exoclick.com propellerads.com onclickads.net trafficjunky.net adskeeper.com adnxs.com hellspy.cz sledujteto.cz prehraj.to adsrvr.org adform.net adroll.com adsterra.net clickadu.com popunder.net hilltopads.net adexchangeclear.com adcash.com adsco.re popmyads.com taboola.com outbrain.com mgid.com adtelligent.com adfox.ru ads.youtube.com pubmatic.com adsafeprotected.com adzerk.net criteo.com'.split(' ')
function blocked(u){
 try{
 const {hostname:h,pathname:p}=new URL(u)
 return blockedHosts.some(d=>h===d||h.endsWith('.'+d))||/^(ads?|popunder|adserver|adservice|adclick|vast|adverts|adnetwork)\./i.test(h)||/\/(vast|vpaid|vmap|popunder|popads|adserver|preroll|midroll|postroll|adclick|adtag|adsbygoogle|ima3|ads)([./_-]|$)/i.test(p)
 }catch{return false}
}
app.whenReady().then(()=>{
 const s=session.fromPartition('persist:bombuj')
 s.webRequest.onBeforeRequest((d,cb)=>cb({cancel:blocked(d.url)}))
})
function insidePlayer(op,value){
 if(!document.documentElement)return null
 if(!window.__kinoClean03){
  window.__kinoClean03=true
  function clean(){
   const hide=e=>{if(e&&!e.querySelector('video,iframe'))e.style.setProperty('display','none','important')}
   for(const a of document.querySelectorAll('ins.adsbygoogle,#ad_banner2,#ad_banner3,.ad-overlay,.ad-banner,.popunder,.ad-container,.vast-overlay,.popup-ad,[data-ad-slot],[id^="google_ads_iframe"]'))hide(a)
   const host=location.hostname.endsWith('.bombuj.si')
   for(const a of document.querySelectorAll('a[href]')){
    if(!/^https?:/.test(a.protocol)||a.origin===location.origin)continue
    if(a.target==='_blank'||a.querySelector('img')||host){
     if(a.querySelector('img,picture,canvas')||/ad_banner|casino|promo/.test(a.className))hide(a)
     a.removeAttribute('href');a.removeAttribute('target')
    }
   }
   if(host){
    for(const mark of document.querySelectorAll('.blink_me_ad,img[src*="/playbutton.png"]')){
     let p=mark.parentElement
     while(p&&p!==document.body){
      const s=getComputedStyle(p)
      if(s.position==='absolute'&&Number(s.zIndex)>=50&&p.tagName!=='A'){hide(p);break}
      p=p.parentElement
     }
    }
    const launch=document.getElementById('zatvorit-rekllamu-popup4')
    if(launch&&document.getElementById('iframediv')){
     launch.removeAttribute('href');launch.removeAttribute('target');hide(launch)
     if(!document.getElementById('kino-start')&&!document.querySelector('#iframediv iframe')){
      const b=document.createElement('button');b.id='kino-start'
      b.textContent='▶   Spustit video'
      b.style.cssText='position:fixed;inset:0;margin:auto;z-index:2147483646;width:226px;height:60px;border-radius:32px;background:#8755ec;color:white;font:600 17px Segoe UI,sans-serif;box-shadow:0 10px 60px #ef345144;border:0;cursor:pointer'
      b.onclick=()=>{launch.click();if(document.querySelector('#iframediv iframe'))b.remove()}
      document.documentElement.append(b)
     }
     if(document.querySelector('#iframediv iframe'))document.getElementById('kino-start')?.remove()
    }
   }
  }
  clean()
  let queued=false
  new MutationObserver(()=>{if(!queued){queued=true;queueMicrotask(()=>{queued=false;clean()})}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['href','src']})
  document.addEventListener('click',e=>{
   const a=e.target.closest?.('a[href]')
   if(a&&a.origin!==location.origin)e.preventDefault()
  },true)
 }
 let v,area=0
 for(const el of document.querySelectorAll('video')){
  const r=el.getBoundingClientRect(),size=r.width*r.height
  if(size>area&&r.width>110&&r.height>60&&getComputedStyle(el).visibility!=='hidden'){v=el;area=size}
 }
 const applyClean=(enabled)=>{
  const old=document.getElementById('matyx-stage')
  if(!enabled){
   old?.remove()
   document.querySelectorAll('[data-matyx-control]').forEach(x=>{x.controls=x.dataset.matyxControl==='1';delete x.dataset.matyxControl})
   document.querySelectorAll('.mx-path,.mx-video').forEach(x=>x.classList.remove('mx-path','mx-video'))
   return
  }
  if(!v||!v.readyState||(!v.currentSrc&&!v.srcObject))return
  if(!v.classList.contains('mx-video')){
   if(old)applyClean(false)
   v.dataset.matyxControl=v.controls?'1':'0'
   v.classList.add('mx-video')
   if(!v.dataset.matClick){
    v.dataset.matClick='1'
    let timer
    v.addEventListener('click',e=>{
     if(!v.classList.contains('mx-video')||!e.isTrusted)return
     e.preventDefault();e.stopImmediatePropagation();clearTimeout(timer)
     if(e.detail===2)v.dataset.expandOnce='1'
     else if(e.detail===1)timer=setTimeout(()=>{if(v.paused)v.play().catch(()=>{});else v.pause()},260)
    },true)
    v.addEventListener('dblclick',e=>{if(v.classList.contains('mx-video')){e.preventDefault();e.stopImmediatePropagation()}},true)
   }
   for(let p=v.parentElement;p;p=p.parentElement)p.classList.add('mx-path')
   const st=document.createElement('style');st.id='matyx-stage'
   st.textContent='html.mx-path,body.mx-path{background:black!important;overflow:hidden!important;margin:0!important} .mx-path{transform:none!important;filter:none!important;perspective:none!important;contain:none!important;clip-path:none!important;opacity:1!important;transition:none!important;max-width:none!important;max-height:none!important} body.mx-path .mx-path{position:static!important;overflow:visible!important} body.mx-path *:not(.mx-path,.mx-video){visibility:hidden!important;pointer-events:none!important} .mx-path::before,.mx-path::after,video.mx-video::-webkit-media-controls{display:none!important} video.mx-video{position:fixed!important;inset:0!important;margin:0!important;display:block!important;visibility:visible!important;z-index:2147483647!important;object-fit:contain!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;background:#000!important;pointer-events:auto!important}'
   document.documentElement.append(st)
  }
  if(v.controls)v.controls=false
 }
 if(op==='clean')applyClean(value)
 if(!v)return null
 const total=Number.isFinite(v.duration)?v.duration:0
 const seek=n=>{if(total)v.currentTime=Math.max(0,Math.min(n,total))}
 if(op==='toggle'){if(v.paused)v.play().catch(()=>{});else v.pause()}
 if(op==='stop'){v.pause();seek(0)}
 if(op==='jump')seek(v.currentTime+value)
 if(op==='resume'&&total>value+10)seek(value)
 if(op==='seek')seek(total*value)
 if(op==='volume'){v.volume=Math.min(1,Math.max(0,value));v.muted=value===0}
 if(op==='mute'){if(!v.volume){v.volume=.5;v.muted=false}else v.muted=!v.muted}
 if(op==='rate')v.playbackRate=Math.max(.5,Math.min(2,value))
 const end=v.buffered.length?v.buffered.end(v.buffered.length-1):0
 const double=op==='read'&&v.dataset.expandOnce==='1'
 if(double)delete v.dataset.expandOnce
 return [area,v.paused,v.currentTime,total,v.volume,v.muted,v.playbackRate,end,double]
}
function controls(v){
 const w=v.webContents
 let target=null,busy=false,moving=false,old=''
 const cursor=setInterval(()=>{
  if(!current())return
  const pt=require('electron').screen.getCursorScreenPoint()
  const key=pt.x+','+pt.y
  if(old!==key){old=key;wake()}
  const hide=expanded&&(moving||v.original)&&Date.now()-lastMove>2800
  if(hide!==unframed){unframed=hide;resize()}
 },150)
 w.once('destroyed',()=>clearInterval(cursor))
 const current=()=>view===v&&!w.isDestroyed()&&!win.isDestroyed()
 const run=(f,op='read',n=0)=>Promise.race([
  f.executeJavaScript('('+insidePlayer.toString()+')('+JSON.stringify(op)+','+n+')',op==='toggle'),
  new Promise(resolve=>setTimeout(()=>resolve(null),1200))
 ])
 async function poll(){
  if(!current()||busy)return
  busy=true
  try{
   const frames=w.mainFrame.framesInSubtree
   const items=await Promise.all(frames.map(async f=>{
    try{const r=await run(f);if(Array.isArray(r)&&r.length===9&&r.every(x=>typeof x==='boolean'||Number.isFinite(x)))return {f,r}}catch{}
   }))
   if(!current())return
   const best=items.filter(Boolean).sort((a,b)=>b.r[0]-a.r[0])[0]
   if(target&&(target!==best?.f||v.original)&&target===v.cleanFrame){
    run(target,'clean',0).catch(()=>{});v.cleanFrame=null
   }
   target=best?.f
   if(target&&!v.original){
    v.cleanFrame=target
    run(target,'clean',1).catch(()=>{})
   }
   if(best?.r[8]&&!v.original)expand(!expanded)
   moving=!!best&&!best.r[1];win.webContents.send('status',{player:best?.r||null,full:expanded})
  }catch{}finally{busy=false}
 }
 v.control=async(op,n=0)=>{
  if(!current()||!target||!['toggle','stop','jump','seek','resume','volume','mute','rate'].includes(op)||!Number.isFinite(n))return
  try{await run(target,op,n);poll()}catch{}
 }
 w.on('before-input-event',(e,i)=>{
  if(i.type!=='keyDown'||v.original||!target||i.control||i.alt||i.meta)return
  const key={Space:['toggle'],ArrowRight:['jump',10],ArrowLeft:['jump',-10],KeyM:['mute']}[i.code]
  if(key){wake();e.preventDefault();if(!i.isAutoRepeat||key[0]==='jump')v.control(...key)}
 })
 const timer=setInterval(poll,360)
 w.once('destroyed',()=>clearInterval(timer))
 w.on('dom-ready',poll)
}