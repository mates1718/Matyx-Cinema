const {app,net,ipcMain,shell}=require('electron')
const fs=require('node:fs/promises'),path=require('node:path')
const unzip=require('node:util').promisify(require('node:zlib').gunzip)
const valid=id=>/^tt\d{6,10}$/.test(id)
const cache=new Map()
let ratings=null
async function get(url,json=true){
 const before=cache.get(url)
 if(before&&before.until>Date.now())return before.task
 const task=(async()=>{
 const res=await net.fetch(url,{signal:AbortSignal.timeout(json?12500:45000)})
 if(!res.ok)throw Error('HTTP '+res.status)
 return json?res.json():Buffer.from(await res.arrayBuffer())
 })()
 if(cache.size>120)cache.delete(cache.keys().next().value)
 cache.set(url,{task,until:Date.now()+600000})
 try{return await task}catch(e){cache.delete(url);throw e}
}
async function loadRatings(){
 const file=path.join(app.getPath('userData'),'ratings.gz')
 let bytes,old
 try{old=await fs.readFile(file);if(Date.now()-(await fs.stat(file)).mtimeMs<86400000)bytes=old}catch{}
 if(!bytes)try{bytes=await get('https://datasets.imdbws.com/title.ratings.tsv.gz',false)}catch{bytes=old}
 if(!bytes)return
 const data=await unzip(bytes,{maxOutputLength:80000000})
 if(!data.toString('utf8',0,30).startsWith('tconst'))return
 if(bytes!==old)await fs.writeFile(file,bytes).catch(()=>{})
 const scores=new Uint8Array(60000000)
 const raw=data.toString('ascii')
 let at=raw.indexOf('\n')+1
 while(at<raw.length){
 const end=raw.indexOf('\n',at),sep=raw.indexOf('\t',at)
 if(end<0||sep<0)break
 const id=Number(raw.slice(at+2,sep))
 if(id<scores.length)scores[id]=Math.round(parseFloat(raw.slice(sep+1,sep+6))*10)
 at=end+1
 }
 ratings=scores
}
module.exports=win=>{
 loadRatings().then(()=>{if(ratings&&!win.isDestroyed())win.webContents.send('status','rated')}).catch(()=>{})
 ipcMain.handle('data',async(e,{op,type='movie',id,q='',genre='',page=0,ids=[]})=>{
 if(e.sender!==win.webContents||!['movie','series'].includes(type))throw Error('Neplatný požadavek')
 const base='https://v3-cinemeta.strem.io/'
 if(op==='scores')return Object.fromEntries(ids.filter(valid).slice(0,600).map(i=>[i,(ratings?.[Number(i.slice(2))]||0)/10]))
 if(op==='open'&&valid(id))return shell.openExternal('https://www.imdb.com/title/'+id+'/')
 if(op==='info'&&valid(id))return (await get(base+'meta/'+type+'/'+id+'.json')).meta
 const enc=encodeURIComponent(q.trim().slice(0,95))
 if(op==='suggest'&&enc)return (await get('https://v3.sg.media-imdb.com/suggestion/x/'+enc+'.json')).d
 const args=[enc?'search='+enc:genre?'genre='+encodeURIComponent(genre):'',page?'skip='+Math.min(5000,Math.abs(parseInt(page))):''].filter(Boolean).join('&')
 const pathName=op==='best'?'imdbRating':'top'
 return (await get(base+'catalog/'+type+'/'+pathName+(args?'/'+args:'')+'.json')).metas
 })
}