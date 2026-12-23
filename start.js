function kinoProblem(reason){
 const main=document.querySelector('main')
 let note=document.getElementById('issue')
 if(!note){note=document.createElement('p');note.id='issue';main.prepend(note)}
 note.textContent='KINO • Chyba rozhraní: '+String(reason).slice(0,250)
}
window.addEventListener('error',e=>kinoProblem(e.message+' (řádek '+e.lineno+')'))
window.addEventListener('unhandledrejection',e=>kinoProblem(e.reason))
if(!window.kino)kinoProblem('Nenačetlo se propojení s aplikací (pre.js).')