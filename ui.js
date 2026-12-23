const $=s=>document.querySelector(s), main=$('main'),dlg=$('dialog'),bar=$('aside'),input=$('#query')
const add=(p,t,text='',c='')=>{let e=document.createElement(t);e.className=c;e.textContent=text;p.append(e);return e}
function btn(p,t,f,c){let e=add(p,'button',t,c);e.type='button';e.onclick=f;return e}
const paths={home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',movie:'M3 4H21V20H3ZM7 4V20M17 4V20M3 9H7M3 15H7M17 9H21M17 15H21',series:'M3 6H21V19H3ZM9 22H15M8 2L12 6 16 2',heart:'M12 21 3 12C-2 4 8 0 12 7 16 0 26 4 21 12Z',history:'M4 10A9 9 0 1 1 4 16M4 4V10H10M12 7V12L16 14',top:'M8 4H16V10Q16 15 12 15Q8 15 8 10ZM8 6H3Q3 12 8 12M16 6H21Q21 12 16 12M12 15V20M8 21H16',grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',search:'M18 10A7.5 7.5 0 1 1 3 10A7.5 7.5 0 1 1 18 10M16 16L22 22',play:'M6 4L20 12 6 20Z',next:'M9 5L16 12 9 19',back:'M15 5L8 12 15 19',random:'M3 6H6C10 6 13 18 17 18H21M18 15L21 18 18 21M3 18H6Q8 18 10 15M14 9Q16 6 17 6H21M18 3L21 6 18 9',info:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 11V16M12 7V7.5',close:'M5 5L19 19M19 5L5 19',people:'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21V19Q4 14 12 14T20 19V21'}
function glyph(e,k){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(svg.namespaceURI,'path')
 svg.setAttribute('viewBox','0 0 24 24');p.setAttribute('d',paths[k]);svg.append(p);e.prepend(svg);return e
}
const parse=h=>new DOMParser().parseFromString(h,'text/html'),txt=e=>e?.textContent.trim().replace(/\s+/g,' ')||'',url=(s,b='https://www.bombuj.si/')=>new URL(s,b).href
const get=k=>{try{return JSON.parse(localStorage.getItem('mx-'+k))||[]}catch{return []}}
const set=(k,v)=>localStorage.setItem('mx-'+k,JSON.stringify(v))
const genres={Action:'Akční',Adventure:'Dobrodružné',Animation:'Animované',Biography:'Životopisné',Comedy:'Komedie',Crime:'Krimi',Documentary:'Dokumentární',Drama:'Drama',Family:'Rodinné',Fantasy:'Fantasy',History:'Historické',Horror:'Horor',Mystery:'Mysteriózní',Romance:'Romantické','Sci-Fi':'Sci-Fi',Sport:'Sportovní',Thriller:'Thriller',War:'Válečné',Western:'Western'}
const data=args=>kino.data(args)
const image=(x,b=false)=>b?x.bg||x.pic:x.pic
const names=x=>x.tags.map(t=>genres[t]||t).join(' · ')
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')
function item(m){
 const id=m.id||m.imdb_id
 return {id,title:m.name||m.l,series:m.type==='series'||/^tv/i.test(m.qid||''),pic:m.poster||m.i?.imageUrl||'https://images.metahub.space/poster/small/'+id+'/img',bg:m.background||'https://images.metahub.space/background/medium/'+id+'/img',year:parseInt(m.year||m.releaseInfo||m.y)||0,tags:m.genres||m.genre||[],score:Number(m.imdbRating)||0,cast:m.cast||[],desc:m.description||'',runtime:m.runtime||'',director:m.director||[]}
}
const tabs={home:'Domů',movie:'Filmy',series:'Seriály',top:'Top IMDb',people:'Herci',heart:'Můj seznam',history:'Historie',grid:'CZ / SK zdroje',info:'O aplikaci'}
let tab='home',seq=0,pool=[],all=[],type='movie',genre='',order='popular',year='',min=0,term='',skip=0,sourcePage=1,heroIndex=0,run=0
const nav=$('nav')
for(const [k,t] of Object.entries(tabs)){
 if(k==='home'||k==='heart'||k==='grid')add(nav,'small',k==='home'?'PROCHÁZET':k==='heart'?'KNIHOVNA':'DALŠÍ')
 glyph(btn(nav,t,()=>go(k)),k).dataset.page=k
}
glyph($('#search i'),'search');glyph($('#heart'),'heart').onclick=()=>go('heart')
glyph($('#random'),'random').onclick=async()=>{if(!pool.length)try{pool=(await data({op:'list'})).map(item)}catch{return go('home')}if(pool.length)openItem(pool[Math.floor(Math.random()*pool.length)])}
$('#search').onsubmit=e=>{e.preventDefault();const q=input.value.trim();go(q?tab==='people'?'people':tab==='grid'?'grid':'search':'home',q)}
input.onsearch=()=>{if(!input.value)go('home')}
function go(k,q='',g='',t='movie'){
 dlg.close();run++;tab=k;term=input.value=q;input.placeholder=k==='people'?'Jméno herce nebo herečky…':k==='grid'?'Vyhledat český název ve zdrojích…':'Hledej filmy, seriály nebo herce…'
 genre=g;type=k==='series'?'series':t;order=k==='top'?'score':'popular';year='';min=0;skip=0;sourcePage=1
 nav.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.page===k))
 scrollTo(0,0);render()
}
function favorite(p,x,compact=false){
 const has=()=>get('saved').some(y=>y.id===x.id)
 const el=btn(p,'',()=>{let arr=get('saved').filter(y=>y.id!==x.id);if(!has())arr.unshift(x);set('saved',arr);update();if(tab==='heart')render()},'fav')
 function update(){el.textContent=compact?'':has()?'Uloženo':'Můj seznam';glyph(el,'heart');el.classList.toggle('filled',has());el.title=has()?'Odebrat ze seznamu':'Uložit do seznamu'}
 update()
}
function img(p,x,b=false){const e=add(p,'img');e.alt='';e.loading=b?'eager':'lazy';e.src=image(x,b);e.onerror=()=>{e.hidden=true};return e}
const star=x=>x.score?'★ '+x.score.toFixed(1):''
function card(p,x){
 const el=btn(p,'',()=>openItem(x),'card'),cover=add(el,'div','','cover')
 img(cover,x);el.title=x.title
 if(x.score)add(cover,'small',star(x),'score')
 if(x.at&&x.total){const meter=add(cover,'progress');meter.value=x.at;meter.max=x.total}
 add(el,'strong',x.title);add(el,'small',[x.meta||x.year||'',genres[x.tags[0]]||x.tags[0]||(x.series?'Seriál':'Film')].filter(Boolean).join('  ·  '))
}
function section(p,t,list,link){
 const h=add(p,'div','','heading');add(h,'h2',t)
 if(link)btn(h,'Zobrazit vše  →',()=>go(link),'link')
 const g=add(p,'div','','cards');list.forEach(x=>card(g,x))
}
function hero(p,list){
 p.replaceChildren();const x=list[heroIndex%list.length]
 img(p,x,true)
 const copy=add(p,'div','','copy'),meta=add(copy,'div','','row')
 add(meta,'small','TIP NA VEČER','tag');if(x.score)add(meta,'small',star(x),'gold')
 add(copy,'h1',x.title)
 add(copy,'div',[x.year,x.runtime,names(x)].filter(Boolean).join('    /    '),'sub')
 const r=add(copy,'div','','row')
 glyph(btn(r,'Přehrát',()=>openItem(x,true),'primary'),'play')
 glyph(btn(r,'Podrobnosti',()=>openItem(x)),'info');favorite(r,x,true)
 const dots=add(p,'div','','dots')
 list.forEach((y,i)=>{const b=btn(dots,'',()=>{heroIndex=i;hero(p,list)},y===x?'active':'');b.title=y.title})
}
function mini(p,x,n){
 const b=btn(p,'',()=>openItem(x),'mini');if(n)add(b,'em',String(n).padStart(2,'0'))
 img(b,x);const d=add(b,'div');add(d,'strong',x.title);add(d,'small',[x.year||'',star(x)||x.meta].filter(Boolean).join('   ·   '))
}
function dashboard(m,s){
 pool=m.length?m:s
 const wrap=add(main,'div','','layout'),center=add(wrap,'div'),side=add(wrap,'div','','side')
 const featured=pool.filter(x=>x.bg&&x.score>=7&&x.tags.includes('Adventure')).concat(pool).filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i).slice(0,5)
 hero(add(center,'section'),featured)
 const seen=get('seen')
 if(seen.some(x=>x.at&&x.total-x.at>15))section(center,'Pokračovat ve sledování',seen.filter(x=>x.at&&x.total-x.at>15).slice(0,6),'history')
 if(m.length)section(center,'Právě populární',m.slice(0,6),'movie')
 if(s.length)section(center,'Seriály na večer',s.slice(0,6),'series')
 const top=add(side,'div','','box');add(top,'h3','Nejlépe hodnocené');add(top,'small','Z aktuálních trendů')
 ;[...m,...s].sort((a,b)=>b.score-a.score).slice(0,5).forEach((x,i)=>mini(top,x,i+1))
 const g=add(side,'div','','box');add(g,'h3','Žánry');const r=add(g,'div','','row')
 for(const v of ['Action','Comedy','Sci-Fi','Thriller','Drama','Horror','Fantasy','Romance'])btn(r,genres[v],()=>go('movie','',v),'chip')
 const saved=get('saved');if(saved.length){const box=add(side,'div','','box');add(box,'h3','Můj seznam');saved.slice(0,3).forEach(x=>mini(box,x))}
}
function choose(p,label,obj,value,handle){
 const s=add(p,'select');s.setAttribute('aria-label',label)
 for(const [k,v] of Object.entries(obj))add(s,'option',v).value=k
 s.value=value;s.onchange=()=>handle(s.value)
}
function filters(){
 const p=add(main,'div','','row filters')
 if(['top','people','search','grid'].includes(tab))choose(p,'Typ',{movie:'Filmy',series:'Seriály'},type,v=>{type=v;sourcePage=1;skip=0;render()})
 if(tab==='grid')return
 choose(p,'Žánr',{'':'Všechny žánry',...genres},genre,v=>{genre=v;skip=0;render()})
 const years={'':'Všechny roky'}
 for(let y=new Date().getFullYear()+1;y>=1920;y--)years['y'+y]=y
 choose(p,'Rok',years,year,v=>{year=v;show()})
 choose(p,'Hodnocení',{0:'IMDb · vše',5:'IMDb 5+',6:'IMDb 6+',7:'IMDb 7+',8:'IMDb 8+',9:'IMDb 9+'},min,v=>{min=+v;show()})
 choose(p,'Řazení',{popular:'Doporučené',score:'Nejvyšší hodnocení',recent:'Nejnovější',name:'Podle názvu'},order,v=>{order=v;show()})
 btn(p,'Reset',()=>go(tab,term),'link')
}
function show(){
 const out=$('#out');if(!out)return
 out.replaceChildren()
 const list=all.filter(x=>(!year||x.year===+year.slice(1))&&x.score>=min&&(!genre||x.tags.includes(genre)))
 if(order==='score')list.sort((a,b)=>b.score-a.score)
 if(order==='recent')list.sort((a,b)=>b.year-a.year)
 if(order==='name')list.sort((a,b)=>a.title.localeCompare(b.title,'cs'))
 if(!list.length)add(out,'p','Žádná shoda v načtených titulech. Zkus jiný filtr nebo načti další.')
 const g=add(out,'div','','cards');list.forEach(x=>card(g,x))
 if(['movie','series','top'].includes(tab)){
 const more=btn(out,'Načíst další',async()=>{
 const id=seq;more.disabled=true
 try{const items=await catalog(skip+50);if(id!==seq)return
 const fresh=items.filter(x=>!all.some(y=>x.id===y.id))
 if(!fresh.length){more.textContent='Konec seznamu';return}
 all.push(...fresh);skip+=50;show()
 }catch{more.disabled=false;more.textContent='Zkusit znovu'}
 },'more')}
 if(tab==='grid'&&!term&&type==='movie'){
 const row=add(out,'div','','row')
 if(sourcePage>1)btn(row,'← Zpět',()=>{sourcePage--;render()})
 if(list.length)btn(row,'Další strana →',()=>{sourcePage++;render();scrollTo(0,0)})
 }
}
async function score(items){
 const scores=await data({op:'scores',ids:items.map(x=>x.id)}).catch(()=>({}))
 for(const x of items)x.score=scores[x.id]||x.score
 return items
}
async function catalog(page){
 const items=await data({op:tab==='top'?'best':'list',type,genre,page})
 return score(items.map(item))
}
async function find(q,t,actor){
 const request=seq
 const [a,b]=await Promise.allSettled([data({op:'list',q,type:t}),actor?[]:data({op:'suggest',q})])
 if(a.status==='rejected'&&b.status==='rejected')throw Error('Vyhledávání není dostupné')
 const arr=[...(b.value||[]).filter(m=>/^tt/.test(m.id)&&(/tvSeries|tvMiniSeries/i.test(m.qid)=== (t==='series'))),...(a.value||[])].map(item)
 const list=arr.filter((x,i)=>x.series===(t==='series')&&arr.findIndex(y=>y.id===x.id)===i)
 if(request!==seq)return []
 if(!actor){await score(list);if(request===seq){all=list;show()}}
 let index=0,count=0
 await Promise.all(Array.from({length:4},async()=>{while(index<list.length&&request===seq){
 const x=list[index++];try{Object.assign(x,item(await data({op:'info',type:t,id:x.id})))}catch{}
 if(++count%4===0&&request===seq&&!dlg.open){
  all=actor?list.filter(y=>y.cast.some(v=>norm(v).includes(norm(q)))):list
  if(all.length)show()
 }
 }}))
 return score(actor?list.filter(x=>x.cast.some(v=>norm(v).includes(norm(q)))):list)
}
async function render(){
 const id=++seq;main.replaceChildren();all=[]
 if(tab==='info'){
 add(main,'h2','Matyx Cinema 1.0');add(main,'p','Soukromá knihovna pro osobní nekomerční použití. Katalog a obrázky poskytují Cinemeta a MetaHub. Vyhledávání používá také návrhy IMDb. Hodnocení se načítají z IMDb jednou denně, záložním zdrojem je Cinemeta.')
 add(main,'p','Information courtesy of IMDb (https://www.imdb.com). Used with permission.');add(main,'p','Filtry roku, hodnocení a řazení platí pro načtené tituly. Herci se hledají v hlavním obsazení vrácených výsledků. Dostupnost u externích přehrávačů se ověřuje až po výběru. Historie a seznam zůstávají na tomto počítači.');return
 }
 if(tab!=='home'){
 add(main,'h2',term?tabs[tab]==='Herci'?'Obsazení · '+term:'Výsledky pro „'+term+'“':tabs[tab])
 if(tab==='people'&&!term){
 add(main,'p','Napiš jméno do vyhledávání nahoře nebo vyber někoho z nabídky.')
 const r=add(main,'div','','row');for(const n of ['Keanu Reeves','Margot Robbie','Cillian Murphy','Zendaya','Leonardo DiCaprio','Ana de Armas','Ryan Gosling','Tom Hardy'])btn(r,n,()=>go('people',n));input.focus();return
 }
 if(tab==='search'){const alt=add(main,'div','','row');btn(alt,'Hledat v obsazení',()=>go('people',term),'link');btn(alt,'Hledat český název',()=>go('grid',term),'link')}
 if(tab==='history'&&get('seen').length)btn(main,'Vymazat historii',()=>{if(confirm('Vymazat historii a uložené pozice?')){set('seen',[]);render()}},'link')
 filters();add(main,'div').id='out'
 }
 const loading=add(main,'p','Načítám tituly…')
 try{
 if(tab==='home'){
 const items=await Promise.allSettled(['movie','series'].map(type=>data({op:'list',type})))
 if(id!==seq)return
 const [m,s]=items.map(r=>(r.value||[]).map(item))
 if(!m.length&&!s.length)throw Error('Katalog je nedostupný.')
 await score([...m,...s]);if(id!==seq)return
 dashboard(m,s);return
 }
 const list=tab==='heart'?get('saved'):tab==='history'?get('seen'):tab==='grid'?await provider(term,type==='series',sourcePage):term?await find(term,type,tab==='people'):await catalog(0)
 if(id!==seq)return
 all=list;show()
 }catch(e){if(id===seq){add(main,'p','Načtení se nezdařilo. '+e.message);btn(main,'Zkusit znovu',render);btn(main,'CZ / SK zdroje',()=>go('grid'))}}
 finally{loading.remove()}
}
function read(html,kind,q){
 const doc=parse(html),series=kind==='series',a=new Map()
 for(const el of doc.querySelectorAll(q?'.cele_a':series?'.hover_serial':'a[href*="online-film-"]')){
 const link=q?el.querySelector('a'):series?el.querySelector('a[href*="/serial/"]'):el
 if(!link)continue
 const u=url(link.getAttribute('href')),img=el.querySelector('img[src*="/covers/"]')
 if(!img&&!q)continue
 let title=txt(el.querySelector(q?'.nazov':series?'a[href*="/serial-"]':'div[style*="font-size:23px"],div[style*="font-size:18px"]'))||img?.alt||txt(el)
 if(!title)continue
 const pic=img?url(img.getAttribute('src')):series?'https://serialy.bombuj.si/images/covers/'+new URL(u).pathname.slice(8)+'.jpg':''
 const meta=series?u.match(/-(\d+x\d+)$/)?.[1]||txt(el.querySelector('.zanre')):[txt(el.querySelector('.movietype')),txt(el.querySelector('.moviecsfd')),txt(el.querySelector('.zanre'))].filter(Boolean).join(' · ')
 a.set(u,{u,pic,title,meta,series})
 }
 return [...a.values()]
}
async function provider(q,series,page=1){
 const k=series?'series':'films'
 return read(await kino.catalog(k,page,q),k,q).map(x=>({...x,id:x.u,score:0,year:0,cast:[],tags:[],director:[]}))
}
function popup(){
 dlg.replaceChildren();if(!dlg.open)dlg.showModal();dlg.scrollTop=0
 glyph(btn(dlg,'',()=>dlg.close(),'close'),'close')
}
function openItem(x,auto=false){
 if(x.u)return detail(x)
 popup()
 const top=add(dlg,'div','','posterHead')
 img(top,x,true);add(top,'h2',x.title)
 const meta=add(dlg,'div','','row')
 if(x.score)add(meta,'b','IMDb  '+x.score.toFixed(1),'gold')
 add(meta,'span',[x.year,x.runtime,names(x)].filter(Boolean).join('  ·  '))
 const actions=add(dlg,'div','','row actions')
 const play=glyph(btn(actions,'Najít přehrávače',()=>lookup(x),'primary'),'play')
 favorite(actions,x)
 btn(actions,'IMDb ↗',()=>data({op:'open',id:x.id}))
 if(x.desc)add(dlg,'p',x.desc)
 if(x.cast.length){add(dlg,'h3','Obsazení');const r=add(dlg,'div','','row');for(const v of x.cast)btn(r,v,()=>{go('people',v,'',x.series?'series':'movie')},'chip')}
 if(x.director.length)add(dlg,'p','Režie · '+x.director.join(', '))
 if(auto)play.click()
}
async function lookup(x){
 popup()
 btn(dlg,'‹ Podrobnosti',()=>openItem(x),'link');add(dlg,'h2',x.title)
 const form=add(dlg,'form','','row')
 const q=add(form,'input');q.value=x.title.replace(/^The /i,'');q.placeholder='Zkus český název'
 add(form,'button','Hledat','primary')
 const panel=add(dlg,'div')
 async function load(){
 const key=++run
 panel.replaceChildren();add(panel,'p','Hledám dostupné přehrávače…')
 try{
 const list=await provider(q.value.trim(),x.series)
 if(!panel.isConnected||key!==run)return
 panel.replaceChildren()
 if(!list.length){add(panel,'p','Zdroj nenalezen. Zkus jiný název nebo jeho část.');return}
 if(!x.series){
 add(panel,'p','Ověřuji shodu podle IMDb…')
 const candidates=list.filter(y=>!x.year||y.title.includes(x.year)).slice(0,3)
 for(const y of candidates){
 if(!panel.isConnected||key!==run)return
 const html=await kino.detail(y.u).catch(()=>'')
 if(!panel.isConnected||key!==run)return
 if(html.match(/imdb_id\s*:\s*['"](tt\d+)/)?.[1]===x.id)return detail({...x,u:y.u,meta:y.meta})
 }
 }
 panel.replaceChildren();add(panel,'p','Vyber správný titul podle názvu a roku.')
 for(const z of list){const b=btn(panel,'',()=>detail({...x,u:z.u,meta:z.meta}),'mini');img(b,z);add(b,'strong',z.title)}
 }catch{if(key===run)panel.textContent='Vyhledání zdroje selhalo. Zkus hledání opakovat.'}
 }
 form.onsubmit=e=>{e.preventDefault();if(q.value.trim())load()};load()
}
let original=false,pending=0,lastSaved=0
function record(x){set('seen',[x,...get('seen').filter(y=>y.u!==x.u)].slice(0,100))}
function mode(value){
 original=value
 $('#mode').textContent=original?'Zpět do Matyx':'Originál'
 $('#mode').title=original?'Obnovit čistý obraz':'Původní přehrávač, titulky a kvalita'
 bar.classList.toggle('original',original);kino.action('mode',value)
}
$('#mode').onclick=()=>mode(!original)
kino.status(s=>{
 if(s==='rated'&&tab==='home'&&!dlg.open&&bar.hidden&&pool.length){render()}
 if(s==='rated'&&all.length){const a=all;score(a).then(()=>{if(a===all)show()})}
 if(!s?.player||bar.hidden||!current)return
 const [,paused,t,d]=s.player
 if(pending&&d){if(pending<d-15)kino.action('media',['resume',pending]);pending=0;return}
 if(d&&t>1&&Math.abs(t-lastSaved)>=4){lastSaved=t;current.at=t;current.total=d;record(current)}
})
function detail(x){
 dlg.replaceChildren();if(!dlg.open)dlg.showModal()
 glyph(btn(dlg,'',()=>dlg.close(),'close'),'close')
 add(dlg,'small',x.series?'SERIÁL':'FILM');add(dlg,'h2',x.title+(x.series&&x.meta?' · '+x.meta:''))
 favorite(dlg,x)
 const info=add(dlg,'p',x.meta),zone=add(dlg,'div')
 async function load(u,label=''){
 zone.replaceChildren();const area=add(zone,'div')
 add(area,'p','Načítám…')
 try{
 const html=await kino.detail(u),d=parse(html)
 if(!area.isConnected)return
 if(!label)info.textContent=d.querySelector('meta[property="og:description"]')?.content||x.meta
 area.replaceChildren()
 const seasons=[...d.querySelectorAll('a[href*="/epizody/ajax2.php"]')]
 if(u.includes('/serial-')&&seasons.length){
 add(area,'h3','Vyber řadu');const row=add(area,'div','','row')
 for(const a of seasons){
 const link=url(a.getAttribute('href'),u),n=new URL(link).searchParams.get('seria')
 btn(row,n+'. řada',()=>load(link,n+'. řada'))
 }return
 }
 if(u.includes('/epizody/')){
 btn(area,'‹ Všechny řady',()=>detail(x));add(area,'h3',label)
 const row=add(area,'div','','row')
 for(const a of d.querySelectorAll('a[href*="/serial/"]')){
 const link=url(a.getAttribute('href'),u),m=link.match(/-(\d+x\d+)$/)
 if(m)btn(row,m[1],()=>detail({...x,u:link,meta:m[1]}))
 }
 if(!row.children.length)throw Error()
 return
 }
 if(x.series){
 const full=u.replace('/serial/','/serial-').replace(/-\d+x\d+$/,'')
 if(full!==u)btn(area,'‹ Všechny epizody',()=>detail({...x,u:full,meta:''}))
 }
 let source=d
 if(!x.series&&html.includes('prehravace_ajax.php')){
 const params=new URLSearchParams(),block=html.split('prehravace_ajax.php')[1].split('success:')[0]
 for(const m of block.matchAll(/\b(url|imdb_id|tmdb_id|vhs|name|hmd|nazovprehraj)\s*:\s*'([^']*)'/g))params.set(m[1],m[2])
 if(params.has('url'))source=parse(await kino.detail(url('prehravace_ajax.php?'+params,u)))
 }
 const choices=[...source.querySelectorAll('li[link]')].filter(e=>!txt(e).includes('VIP')&&e.getAttribute('link').includes('/prehravace_final/')).map(e=>({name:txt(e),link:url(e.getAttribute('link'),u)}))
 if(!choices.length)throw Error()
 add(area,'h3','Vyber přehrávač'+(x.series?' • '+x.meta:''))
 const row=add(area,'div','','row')
 choices.forEach((c,i)=>btn(row,c.name,()=>watch(x,choices,i),i?'':'primary'))
 add(area,'p','Pokud video nejde spustit, zkus jiný zdroj. Obsah přehrávačů včetně reklam dodávají externí služby.')
 }catch{add(area,'p','Zdroje se nepodařilo načíst.');btn(area,'Zkusit znovu',()=>load(u,label))}
 }
 load(x.u)
}
let current
function watch(x,choices,index){
 current=x;dlg.close();bar.hidden=false;pending=get('seen').find(y=>y.u===x.u)?.at||0;lastSaved=0;record({...x,at:pending})
 const select=$('aside select');select.replaceChildren()
 choices.forEach(c=>add(select,'option',c.name))
 select.selectedIndex=index
 select.onchange=()=>{
 $('aside span').textContent=x.title+'  '+(x.series?x.meta:'')
 pending=get('seen').find(y=>y.u===x.u)?.at||pending;refreshDeck(null);kino.action('play',choices[select.selectedIndex].link);mode(false)
 }
 select.onchange()
}
kino.status(s=>{
 if(s==='error')$('aside span').textContent='Chyba načtení. Vyber jiný zdroj.'
 if(s==='closed'){bar.hidden=true;if(['history','home'].includes(tab))render();detail(current)}
})
$('#leave').onclick=()=>kino.action('exit')
$('#reload').onclick=()=>kino.action('reload')
$('#full').onclick=()=>kino.action('full')
document.onkeydown=e=>{if(e.ctrlKey&&e.code==='KeyK'&&bar.hidden){e.preventDefault();dlg.close();input.focus();input.select()}}


const icons={
 play:'M7 4L20 12 7 20Z',pause:'M6 4H10V20H6ZM14 4H18V20H14Z',stop:'M5 5H19V19H5Z',
 back:'M19 12H5M12 5L5 12 12 19',reload:'M20 10a8 8 0 1 0 0 5M20 4v6h-6',
 prev:'M4 10a9 9 0 1 1 1 8M4 4v6h6',next:'M20 10a9 9 0 1 0-1 8M20 4v6h-6',
 full:'M3 9V4h6M15 4h6v5M21 15v5h-6M9 20H3v-5',shrink:'M9 4v5H3M21 9h-6V4M15 20v-5h6M3 15h6v5',
 sound:'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6M19 6q6 6 0 12',
 mute:'M3 9h4l5-4v14l-5-4H3ZM16 10l5 5M21 10l-5 5',
 shield:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5ZM8 12l3 3 5-6'
}
function icon(el,id,title){
 if(el.dataset.icon===id)return
 el.dataset.icon=id;el.title=title;el.setAttribute('aria-label',title)
 const fill=['play','pause','stop'].includes(id)
 el.innerHTML='<svg viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="'+icons[id]+'"/></svg>'
 if(id==='prev'||id==='next')add(el,'em','10')
}
const control=(op,n=0)=>kino.action('media',[op,n])
const deck=add(bar,'footer'),line=add(deck,'div','','timeline'),tools=add(deck,'div','','tools')
const left=add(tools,'div'),mid=add(tools,'div'),right=add(tools,'div')
function key(p,id,op,n,title){
 const b=btn(p,'',()=>control(op,n));icon(b,id,title);return b
}
const time=n=>[Math.floor(n/3600),Math.floor(n/60)%60,Math.floor(n)%60].slice(n>=3600?0:1).map(i=>String(i).padStart(2,'0')).join(':')
function paint(el,n,buffer=0){
 el.value=Math.round(n*10000)
 el.style.setProperty('--played',el.value/100+'%')
 el.style.setProperty('--loaded',Math.min(100,buffer*100)+'%')
}
function slider(p,op,label){
 const el=add(p,'input');el.type='range';el.min=0;el.max=10000;el.step=1;el.className=op
 el.setAttribute('aria-label',label)
 el.oninput=()=>{const n=el.value/10000;paint(el,n);if(op==='volume')control(op,n);else clock.textContent=time(n*duration)}
 if(op==='seek')el.onchange=()=>control(op,el.value/10000)
 return el
}
const clock=add(line,'output','00:00'),track=add(line,'div','','track'),pos=slider(track,'seek','Pozice ve videu'),hint=add(track,'output','','hint'),endTime=add(line,'output','00:00')
let duration=0
pos.onpointermove=e=>{const n=Math.min(1,Math.max(0,e.offsetX/pos.clientWidth));hint.textContent=time(n*duration);hint.style.left='clamp(34px,'+100*n+'%,100% - 34px)'}
const sound=key(left,'sound','mute',0,'Ztlumit (M)'),volume=slider(left,'volume','Hlasitost'),volText=add(left,'output')
key(mid,'prev','jump',-10,'Zpět o 10 s (←)')
const playKey=key(mid,'play','toggle',0,'Přehrát (mezerník)')
key(mid,'next','jump',10,'Vpřed o 10 s (→)')
key(right,'stop','stop',0,'Zastavit a vrátit na začátek')
const rate=add(right,'select');rate.title='Rychlost přehrávání';rate.setAttribute('aria-label',rate.title)
for(const n of [.5,.75,1,1.25,1.5,1.75,2])add(rate,'option',String(n).replace('.',',')+'×').value=n
rate.onchange=()=>control('rate',Number(rate.value))
const fullKey=$('#full')
right.append(fullKey)
icon(fullKey,'full','Celá obrazovka (F11)')
icon($('#reload'),'reload','Znovu načíst zdroj')
icon($('#leave'),'back','Zpět do katalogu')
const guard=add(bar,'div','','guard')
icon(guard,'shield','Filtrování reklam je zapnuté')
bar.insertBefore(guard,$('aside select'))
const state=add(bar,'div','','state')
bar.insertBefore(state,guard)
$('aside select').setAttribute('aria-label','Zdroj videa')
function refreshDeck(r){
 for(const el of deck.querySelectorAll('button,input,select'))if(el!==fullKey)el.disabled=!r
 const [,paused,t,d,vol,muted,speed,end]=r||[0,true,0,0,0,false,1,0]
 duration=d
 state.textContent=!r?'Spusť video ve zdroji':paused?'Pozastaveno':'Přehrává se'
 state.classList.toggle('active',!!r&&!paused)
 icon(playKey,paused?'play':'pause',paused?'Přehrát (mezerník)':'Pozastavit (mezerník)')
 icon(sound,muted||!vol?'mute':'sound',muted||!vol?'Zapnout zvuk (M)':'Ztlumit (M)')
 pos.disabled=!d
 if(!pos.matches(':active')){paint(pos,d?t/d:0,d?end/d:0);clock.textContent=time(t)}
 endTime.textContent=d?time(d):r?'—':'00:00'
 if(!volume.matches(':active')){paint(volume,muted?0:vol);volText.textContent=Math.round(volume.value/100)+' %'}
 if(document.activeElement!==rate)rate.value=speed
}
refreshDeck(null)
kino.status(s=>{
 if(s&&typeof s==='object'&&'player' in s){
 refreshDeck(s.player);icon(fullKey,s.full?'shrink':'full',s.full?'Zmenšit (F11)':'Celá obrazovka (F11)')
 }else refreshDeck(null)
})
window.addEventListener('keydown',e=>{
 if(bar.hidden)return
 if(e.code==='F11')return
 if(e.target.matches('input,select,button'))return
 const action={Space:['toggle'],KeyM:['mute'],ArrowRight:['jump',10],ArrowLeft:['jump',-10]}[e.code]
 if(action){e.preventDefault();control(...action)}
})

go('home')