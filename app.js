const $=s=>document.querySelector(s), q=$('input'), modal=$('dialog'),article=$('article')
const [group,sort,tier,votes,genre,format,mode]=[...document.querySelectorAll('select')]
const icons={
 search:'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0',
 info:'M12 11v5M12 7.5v.2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
 filter:'M2 7h4m4 0h12M2 17h12m4 0h4M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 sort:'M3 6h12M3 12h8M3 18h4M18 5v15m-4-4 4 4 4-4',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',close:'M5 5l14 14M19 5 5 19'
}
document.querySelectorAll('i').forEach(el=>el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[el.dataset.icon]+'"/></svg>')
const levels=['S','A','B','C','D','F','Provisional','Unrated']
const colors=['#ffc661','#ff8980','#bca2ff','#75c6ff','#81e0bd','#fb93c4','#c7ccd6','#b0b8c4']
const clean=t=>t.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
const sources=[...document.querySelectorAll('[data-source]')]
const sourceId=()=>sources[source].dataset.source
let source=Math.max(0,sources.findIndex(el=>el.dataset.source===new URLSearchParams(location.search).get('source')))
const rating=(r,index=source)=>ratings[r[0]][index-1]
const volume=r=>source?(rating(r)?.[1]||0):r[1]
const count=n=>n.toLocaleString('en-US')+(source?' rating':' vote')+(n===1?'':'s')
const community=([t,n,s])=>!n?0:n>=10?s:(s*n+21.82963496)/(n+10)
const score=r=>source?(rating(r)?.[0]||0):community(r)
const value=r=>(source?'★ ':'')+score(r).toFixed(2)+(volume(r)<10?'*':'')
const level=r=>!volume(r)?7:volume(r)<+mode.value?6:(source?[4.5,4.25,4,3.75,3.5,0]:[3.5,3,2.5,2,1.5,0]).findIndex(x=>score(r)>=x)
const communityBands=[6,3.5,3,2.5,2,1.5,-2]
const starBands=[5,4.5,4.25,4,3.75,3.5,0]
function strength(r){
 const index=level(r)
 if(index===7)return 0
 const bounds=source?starBands:communityBands
 const bottom=index===6?bounds[6]:bounds[index+1]
 const top=index===6?bounds[0]:bounds[index]
 const fraction=Math.min(1,Math.max(0,(score(r)-bottom)/(top-bottom)))
 return fraction+.30*Math.log2(1+volume(r))
}
function weighted(a,b){
 return level(a)-level(b)||strength(b)-strength(a)||score(b)-score(a)||volume(b)-volume(a)
}

function comparison(parent,r){
 const wrap=add(parent,'div',null,'comparison')
 for(let i=0;i<3;i++){
  const [avg,n]=i?(rating(r,i)||[]):[community(r),r[1]]
  const row=add(wrap,'div',null,i===source?'chosen':'')
  add(row,'span',sources[i].textContent)

  add(row,'b',n?(i?'★ ':'')+avg.toFixed(2):'—')
  add(row,'span',n?n.toLocaleString('en-US')+(i?' rating':' vote')+(n===1?'':'s'):'Unavailable')
 }
}
const title=r=>r[0], author=r=>r[5]||'~'
const band=r=>volume(r)>=50?'50+':volume(r)>=25?'25–49':volume(r)>=10?'10–24':volume(r)>=5?'5–9':volume(r)?'1–4':'0'
const buckets=['50+','25–49','10–24','5–9','1–4','0']
const initial=t=>/^[a-z]/i.test(clean(t))?clean(t)[0].toUpperCase():'#'
const key=r=>[levels[level(r)],band(r),initial(title(r)),initial(author(r)),'All'][group.selectedIndex]
levels.forEach((t,i)=>tier.add(new Option(i<6?t+' tier':t,t)))
const tags=books.flatMap(r=>r[8])
for(const tag of [...new Set(tags)].sort())if(tags.filter(x=>x===tag).length>=2&&tag!=='Audiobook')genre.add(new Option(tag,tag))
const terms=new Map(books.map(r=>[r,clean([r[0],r[5],r[6]].join(' '))]))
function add(parent,tag,text,cls){
 const el=document.createElement(tag)
 if(text!=null)el.textContent=text
 if(cls)el.className=cls
 parent.append(el)
 return el
}
function cover(el,r,lazy=true){
 const frame=add(el,'span',null,'cover')
 frame.setAttribute('aria-hidden','true')
 if(r[4]){
 const img=add(frame,'img')
 img.alt=''
 if(lazy)img.loading='lazy'
 img.onerror=()=>{img.remove();frame.textContent=r[0]}
 img.onload=()=>{if(img.naturalWidth/img.naturalHeight>.86)img.className='square'}
 img.src=r[4]
 }else frame.textContent=r[0]
}
const peek=add(document.body,'div',null,'peek')
peek.id='preview'
peek.hidden=true
peek.setAttribute('role','tooltip')
let activeCard,openTimer,closeTimer
const canHover=matchMedia('(any-hover:hover) and (any-pointer:fine)')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const motionTime=540
const motionCurve='cubic-bezier(.38,0,.26,1)'
let neighbors=[]
function shiftBooks(card,update){
 if(reduce.matches){update();return}
 const positions=[]
 const remember=el=>{
  const rect=el.getBoundingClientRect()
  if(rect.top>innerHeight+500)return false
  positions.push([el,rect])
  return true
 }
 let next=card.nextElementSibling
 while(next&&positions.length<45&&remember(next))next=next.nextElementSibling
 next=card.closest('section').nextElementSibling
 while(next&&remember(next))next=next.nextElementSibling
 update()
 const after=positions.map(([el])=>el.getBoundingClientRect())
 positions.forEach(([item,before],i)=>{
  const dx=before.left-after[i].left,dy=before.top-after[i].top
  if(!dx&&!dy)return
  const translate='translate('+dx+'px,'+dy+'px)'
  const wraps=dx&&Math.abs(dy)>before.height*.65
  const frames=wraps?
   [{transform:translate,opacity:1},{transform:translate,opacity:0,offset:.24},
    {transform:'translateY(9px)',opacity:0,offset:.48},{transform:'none',opacity:1}]:
   [{transform:translate},{transform:'none',offset:.74},{transform:'none'}]
  neighbors.push(item.animate(frames,{duration:motionTime,easing:motionCurve,fill:'both'}))
 })
}
function hidePreview(preserveHover=false){
 if(preserveHover!==true)cancelHover()
 clearTimeout(closeTimer)
 for(const a of [...turns,...neighbors]){a.onfinish=null;a.cancel()}
 turns=[]
 neighbors=[]
 closing=false
 activeCard?.classList.remove('previewing','opened')
 activeCard?.removeAttribute('aria-describedby')
 peek.hidden=true
 peek.remove()
 activeCard=null
}
function leavePreview(){
 clearTimeout(closeTimer)
 if(activeCard&&!modal.open)closeTimer=setTimeout(closeBook,75)
}
function titleDecor(page,r){
 const mark=add(page,'div',null,'silk')
 mark.setAttribute('aria-label',levels[level(r)]+(level(r)<6?' tier':''))
 if(level(r)<6){
  add(mark,'b',levels[level(r)])
  add(mark,'span','Tier')
 }else{
  mark.classList.add('plain')
 }
 const rule=add(page,'div',null,'printerRule')
 rule.setAttribute('aria-hidden','true')
}
function bookInfo(parent,r){
 const [year,pages,description,distribution,excerpt]=previews[r[0]]
 const facts=[year,pages>0?pages.toLocaleString('en-US')+' pages':'',r[9]?'Audiobook':''].filter(Boolean)
 if(facts.length)add(parent,'div',facts.join('  ·  '),'facts')
 if(description){
  add(parent,'p',description.replace(/\.{3,}/g,'…'),'synopsis')
  if(excerpt)add(parent,'small','From Hardcover','credit')
 }
 if(r[8].length)add(parent,'div',r[8].slice(0,3).join(' · '),'genres')
 comparison(parent,r)
 if(!r[1]){add(parent,'div','No community votes yet','voteHeading');return}
 const heading=add(parent,'div','Community votes','voteHeading')
 add(heading,'span',r[1].toLocaleString('en-US')+' total')
 const track=add(parent,'div',null,'distribution')
 const ranks=['SS','S','A','B','C','D','E','F']
 const palette=['#95651a','#e6a333','#d66c55','#8465bb','#4382b1','#318474','#b2683a','#a53165']
 const labels=[]
 distribution.forEach((n,i)=>{
  if(!n)return
  labels.push([ranks[i],n,palette[i]])
  const piece=add(track,'span')
  piece.style.flex=n
  piece.style.background=palette[i]
 })
 track.setAttribute('aria-hidden','true')
 const legend=add(parent,'div',null,'breakdown')
 for(const [rank,n,color] of labels){
  const item=add(legend,'span')
  item.style.setProperty('--ink',color)
  add(item,'b',rank)
  item.append(String(n))
  item.setAttribute('aria-label',rank+' · '+n+(n===1?' vote':' votes'))
 }
}
let turns=[],closing=false
function turnPages(spread,coverRect,below){
 if(reduce.matches)return
 const area=spread.getBoundingClientRect()
 const size=below ? .8 : coverRect.width*2/area.width
 const dx=below?-area.width*.20:coverRect.left-area.left-area.width/2
 const height=below ? .8 : coverRect.height/area.height
 const opts={duration:motionTime,easing:motionCurve,fill:'both'}
 const move=spread.animate([
  {transform:'translateX('+dx+'px) scale('+size+','+height+')',opacity:below?0:1},
  {opacity:1,offset:.26},
  {transform:'none',opacity:1}
 ],opts)
 const hinge=spread.querySelector('.binding').animate([
  {transform:'rotateY(0deg)'},{transform:'rotateY(-180deg)'}
 ],opts)
 const leaf=spread.querySelector('.leaf').animate([
  {transform:'rotateY(0deg)',opacity:1,offset:0},
  {transform:'rotateY(-9deg)',opacity:1,offset:.19},
  {transform:'rotateY(-129deg)',opacity:1,offset:.73},
  {transform:'rotateY(-179deg)',opacity:0,offset:1}
 ],opts)
 const text=spread.querySelector('.pageText').animate([
  {opacity:0},{opacity:0,offset:.44},{opacity:1,offset:.9},{opacity:1}
 ],opts)
 turns=[move,hinge,leaf,text]
}
function closeBook(){
 if(modal.open)return
 if(!turns.length||reduce.matches){hidePreview();return}
 if(closing)return
 closing=true
 for(const turn of [...turns,...neighbors])turn.reverse()
 turns[0].onfinish=()=>hidePreview(true)
}
function keepOpen(){
 clearTimeout(closeTimer)
 if(!closing)return
 closing=false
 turns[0].onfinish=null
 for(const turn of [...turns,...neighbors])turn.reverse()
}
function showPreview(card,r){
 hidePreview()
 if(modal.open||!card.isConnected||innerWidth<750)return
 const shelf=card.parentElement
 const rect=card.getBoundingClientRect()
 const art=card.querySelector('.cover')
 const coverRect=art.getBoundingClientRect()
 const gap=parseFloat(getComputedStyle(shelf).columnGap)
 const space=shelf.getBoundingClientRect().right-rect.right
 const below=compact||space+2<2*(rect.width+gap)
 peek.replaceChildren()
 peek.className=below?'peek below':'peek'
 peek.style.setProperty('--extension',-(rect.width+gap)+'px')
 peek.style.setProperty('--page-height',Math.max(310,Math.round(coverRect.height))+'px')
 const spread=add(peek,'div',null,'spread')
 const page=add(spread,'div',null,'paper readingPage')
 const box=add(page,'div',null,'pageText')
 const label=levels[level(r)]+(level(r)<6?' tier':'')
 const bar=add(box,'div',null,'peekBar')
 add(bar,'b',level(r)<6?sources[source].textContent:label)
 add(bar,'span',volume(r)?value(r)+' · '+count(volume(r)):'No matching score')
 bookInfo(box,r)
 const leaf=add(spread,'div',null,'leaf')
 leaf.setAttribute('aria-hidden','true')
 const hinge=add(spread,'div',null,'binding')
 const front=add(hinge,'div',null,'jacket')
 front.append(art.cloneNode(true))
 const left=add(hinge,'div',null,'paper titlePage')
 const thumb=art.cloneNode(true)
 left.append(thumb)
 titleDecor(left,r)
 add(left,'h2',r[0])
 if(r[5])add(left,'div',r[5],'byline')
 if(r[6]&&clean(r[6])!==clean(r[0]))add(left,'div',r[6],'edition')
 shiftBooks(card,()=>{
  card.after(peek)
  peek.hidden=false
 })
 activeCard=card
 card.classList.add('previewing')
 card.classList.toggle('opened',!below)
 card.setAttribute('aria-describedby',peek.id)
 turnPages(spread,coverRect,below)
}
const hoverDelay=600
let pendingCard, lastX, lastY, scrollClosing=false
const previewBooks=new WeakMap()
function cancelHover(){
 clearTimeout(openTimer)
 openTimer=null
 pendingCard=null
}
// Only actual pointer travel starts a preview. Layout shifts and scrolling
// can fire pointerenter even when the mouse is completely still.
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||modal.open||!canHover.matches)return
 if(lastX===e.clientX&&lastY===e.clientY)return
 lastX=e.clientX
 lastY=e.clientY
 scrollClosing=false
 const card=e.target.closest('.card')
 if(card&&card===pendingCard)return
 cancelHover()
 if(peek.contains(e.target)||(card&&card===activeCard)){keepOpen();return}
 if(!card||!previewBooks.has(card))return
 if(activeCard)closeBook()
 pendingCard=card
 openTimer=setTimeout(()=>{
  cancelHover()
  const target=document.elementFromPoint(lastX,lastY)
  if(!modal.open&&card.contains(target))showPreview(card,previewBooks.get(card))
 },hoverDelay)
})
function bindPreview(card,r){
 previewBooks.set(card,r)
 card.onpointerleave=()=>{
  if(pendingCard===card)cancelHover()
  if(activeCard===card)leavePreview()
 }
 card.onfocus=()=>{if(card.matches(':focus-visible'))showPreview(card,r)}
 card.onblur=()=>{if(!modal.open)leavePreview()}
}
peek.onpointerenter=()=>{if(!scrollClosing)keepOpen()}
peek.onpointerleave=leavePreview
peek.onclick=()=>activeCard?.click()
window.addEventListener('scroll',()=>{
 // Scrolling can move a new cover under a stationary pointer.
 scrollClosing=true
 cancelHover()
 if(activeCard&&!modal.open)closeBook()
},{passive:true})
window.addEventListener('resize',hidePreview)
window.addEventListener('blur',hidePreview)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open)closeBook()})
let zoom,originCard,exiting=false
const dismissal=modal.querySelector('form')
function dismiss(){
 if(!modal.classList.contains('reader')||reduce.matches||!zoom){modal.close();return}
 if(exiting)return
 exiting=true
 modal.classList.add('exiting')
 zoom.onfinish=()=>modal.close()
 zoom.reverse()
}
dismissal.onsubmit=e=>{e.preventDefault();dismiss()}
modal.oncancel=e=>{e.preventDefault();dismiss()}
modal.onclick=e=>{if(e.target===modal)dismiss()}
modal.addEventListener('close',()=>{
 zoom?.cancel()
 zoom=null
 exiting=false
 modal.classList.remove('reader','exiting')
 modal.removeAttribute('aria-labelledby')
 document.documentElement.classList.remove('reading')
 originCard?.focus({preventScroll:true})
 originCard=null
 if(activeCard)closeBook()
})
function details(r,card){
 cancelHover()
 clearTimeout(closeTimer)
 keepOpen()
 const origin=activeCard===card?peek:card.querySelector('.cover')
 const rect=origin.getBoundingClientRect()
 originCard=card
 const [t,n,s,slug,img,a,book,src]=r
 article.replaceChildren()
 modal.classList.add('reader')
 modal.setAttribute('aria-labelledby','bookTitle')
 const left=add(article,'div',null,'frontispiece')
 cover(left,r,false)
 titleDecor(left,r)
 add(left,'h2',t).id='bookTitle'
 if(a)add(left,'div',a,'writer')
 if(book&&clean(book)!==clean(t)){
  const edition=book.toLowerCase().startsWith(t.toLowerCase())?book.slice(t.length).replace(/^[ ,:–-]+/,''):book
  if(edition)add(left,'div',edition,'volumeTitle')
 }
 if(src)add(left,'small','Cover from '+src)
 const right=add(article,'div',null,'inside')
 const bar=add(right,'div',null,'peekBar')
 add(bar,'b',level(r)<6?sources[source].textContent+' ranking':levels[level(r)])
 add(bar,'span',volume(r)?value(r)+' · '+count(volume(r)):sources[source].textContent)
 if(volume(r)&&volume(r)<10)add(right,'small','Provisional · Fewer than 10 '+(source?'ratings':'votes'))
 bookInfo(right,r)
 const links=add(right,'div',null,'bookLinks')
 function link(text,url){
  const el=add(links,'a',text+' ↗')
  el.href=url;el.target='_blank';el.rel='noopener noreferrer'
  return el
 }
 link(slug?'Hardcover':'Search Hardcover',slug?'https://hardcover.app/books/'+slug:'https://hardcover.app/search?q='+encodeURIComponent(t))
 const gr=rating(r,2)
 if(gr){
  link('Goodreads',gr[2]).title=gr[3]
  if(![clean(t),clean(book)].includes(clean(gr[3].split(' (')[0])))add(right,'small','Goodreads edition · '+gr[3])
 }
 document.documentElement.classList.add('reading')
 modal.showModal()
 modal.scrollTop=0
 if(reduce.matches)return
 const end=article.getBoundingClientRect()
 const x=rect.left+rect.width/2-end.left-end.width/2
 const y=rect.top+rect.height/2-end.top-end.height/2
 const scale=Math.max(.24,Math.min(.93,rect.width/end.width))
 zoom=article.animate([
  {transform:'translate('+x+'px,'+y+'px) scale('+scale+')',opacity:0},
  {opacity:1,offset:.32},{transform:'none',opacity:1}
 ],{duration:420,easing:'cubic-bezier(.32,0,.2,1)',fill:'both'})
}
function matches(r){
 const n=volume(r),v=votes.value
 return (!tier.value||levels[level(r)]===tier.value)&&(!genre.value||r[8].includes(genre.value))&&(!format.value||r[9])&&(!v||(v==='low'?n>0&&n<10:v==='zero'?!n:n>=+v))
}
let compact=false
function render(){
 hidePreview()
 const main=$('main'),jumps=$('#jumps'),term=clean(q.value)
 main.replaceChildren();jumps.replaceChildren()
 const rows=books.filter(r=>matches(r)&&terms.get(r).includes(term))
 const byScore=(a,b)=>score(b)-score(a)||volume(b)-volume(a)
 rows.sort([weighted,(a,b)=>volume(b)-volume(a)||byScore(a,b),(a,b)=>title(a).localeCompare(title(b)),(a,b)=>author(a).localeCompare(author(b)),byScore][sort.selectedIndex])
 const groups=new Map()
 for(const r of rows){const k=key(r);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 const order=[levels,buckets][group.selectedIndex]
 const keys=[...groups.keys()].sort((a,b)=>order?order.indexOf(a)-order.indexOf(b):a.localeCompare(b))
 const active=[tier,votes,genre,format].filter(el=>el.selectedIndex).length+Number(mode.value!==(source?'10':'1'))
 $('#filters span').textContent=active||''
 const params=new URLSearchParams()
 for(const el of document.querySelectorAll('select'))if(el.selectedIndex||source&&el===mode)params.set(el.id,el.value)
 if(source)params.set('source',sourceId())
 if(q.value)params.set('q',q.value)
 if(compact)params.set('view','list')
 if(location.protocol.startsWith('http'))history.replaceState(null,'',location.pathname+(params.size?'?'+params:''))
 $('#stats').textContent=rows.length+(rows.length!==books.length?' of '+books.length:'')+' series  ·  '+(source?rows.filter(r=>volume(r)).length+' with ratings':count(rows.reduce((s,r)=>s+volume(r),0)))
 main.className=compact?'compact':''
 for(const [idx,k] of keys.entries()){
 const rs=groups.get(k),color=colors[levels.indexOf(k)]||'#95e5d0'
 const section=add(main,'section');section.id='group-'+idx
 section.style.setProperty('--c',color)
 if(group.selectedIndex!==4){
 const jump=add(jumps,'button',k)
 jump.style.color=color
 if(keys.length<10)add(jump,'span',rs.length)
 jump.onclick=()=>{panel(false);section.scrollIntoView()}
 const side=add(section,'aside'),label=add(side,'div')
 add(label,'strong',k,k.length>1?'long':'')
 add(label,'span',rs.length+' series')
 }
 const shelf=add(section,'div',null,idx===0&&rs.length===3&&k.length===1?'shelf featured':'shelf')
 for(const r of rs){
 const card=add(shelf,'button',null,'card')
 cover(card,r)
 const copy=add(card,'span',null,'copy')
 add(copy,'b',r[0])
 if(r[5])add(copy,'span',r[5],'author')
 const meta=add(card,'span',null,'meta')
 if(group.selectedIndex!==0)add(meta,'b',levels[level(r)]).style.color=colors[level(r)]
 if(volume(r))add(meta,'span',value(r))
 add(meta,'span',source&&!volume(r)?'Unavailable':count(volume(r)))
 bindPreview(card,r)
 card.onclick=()=>details(r,card)
 }
 }
 if(!rows.length){add(main,'h2','No series match these filters.');add(main,'button','Clear search and filters').onclick=reset}
}
function panel(open){
 $('#panel').hidden=!open
 $('#filters').setAttribute('aria-expanded',String(open))
}
function refresh(){
 sources.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===source)))
 $('#unit').textContent=group.options[1].textContent=source?'Ratings':'Votes'
 sort.options[1].textContent=source?'Most ratings':'Most votes'
 votes.options[7].textContent=source?'Unavailable':'No votes'
 tier.options[8].textContent=source?'Unavailable':'Unrated'
 levels[7]=source?'Unavailable':'Unrated'
 tier.options[8].value=levels[7]
 document.body.classList.toggle('external',!!source)

 tier.options[7].hidden=mode.value==='1'
 if(mode.value==='1'&&tier.value==='Provisional')tier.value=''
 scrollTo(0,0);render()
}
function reset(){q.value='';for(const el of document.querySelectorAll('select'))el.selectedIndex=0;mode.value=source?'10':'1';refresh()}
$('#filters').onclick=()=>panel($('#panel').hidden)
$('#done').onclick=()=>panel(false)
$('#clear').onclick=reset
for(const el of document.querySelectorAll('select'))el.onchange=refresh
q.oninput=refresh
for(const id of ['grid','list'])$('#'+id).onclick=()=>{
 compact=id==='list'
 $('#grid').setAttribute('aria-pressed',String(!compact))
 $('#list').setAttribute('aria-pressed',String(compact))
 refresh()
}
document.addEventListener('keydown',e=>{
 if(!modal.open&&e.key==='/'&&document.activeElement!==q){e.preventDefault();q.focus()}
 if(e.key==='Escape'&&!modal.open)panel(false)
})
new ResizeObserver(()=>document.documentElement.style.setProperty('--dock',$('nav').offsetHeight+'px')).observe($('nav'))
$('#about').onclick=()=>{
 hidePreview()
 article.innerHTML='<h2>How scoring works</h2><b>Weighted order</b><p>Within each tier, the default sort gives up to one point for the score’s position in that tier, plus 0.30 points for every doubling of the vote or rating count plus one. This puts 80 votes ahead of five in the same tier. The extra points only affect order. Choose Top score to sort by the displayed score alone.</p><b>Hardcover and Goodreads</b><p>These are snapshots of five-star averages for individual books, usually the first in a series. Editions can differ. Higher rating counts break ties. The site assigns tiers at 4.50 for S, 4.25 for A, 4.00 for B, 3.75 for C and 3.50 for D. Lower averages fall in F.</p><p>By default, fewer than 10 ratings puts a book in Provisional. Choose Rank all to include it. An asterisk marks small samples. Unavailable means there is no verified score here.</p><p>Ratings were collected December 18, 2026. Goodreads search results may reflect earlier counts. Select a book to compare sources and open the original listings.</p><b>Community</b><p>Each community vote contributes points. SS earns 6, S earns 5, A earns 4, B earns 3, C earns 2 and D earns 1. E subtracts 1 and F subtracts 2.</p><p>The spreadsheet gives every series the equivalent of 10 extra votes at the overall average of 2.183. This reduces the impact of small samples.</p><b>Weighted score thresholds</b><p>S ≥ 3.5 · A ≥ 3 · B ≥ 2.5 · C ≥ 2 · D ≥ 1.5 · F below 1.5</p><p>These bands are specific to this site. Series with 1–9 votes are provisional until they reach 10 votes. Rank all includes them with an asterisk. The spreadsheet’s 10-vote minimum puts them in a separate group. Unrated series have no votes.</p><p>Select a title to see its score and Hardcover link. A text cover indicates missing or unverified artwork.</p>'
 modal.showModal()
}



sources.forEach((btn,i)=>btn.onclick=()=>{
 if(i===source)return
 source=i
 mode.value=source?'10':'1'
 if(tier.selectedIndex>=7)tier.value=''
 refresh()
})
const params=new URLSearchParams(location.search)
for(const el of document.querySelectorAll('select')){
 if([...el.options].some(o=>o.value===params.get(el.id)))el.value=params.get(el.id)
}
if(source&&params.get('tier')==='Unavailable')tier.selectedIndex=8
if(source&&!params.has('mode'))mode.value='10'
q.value=params.get('q')||''
if(params.get('view')==='list')$('#list').click()
else refresh()
const narrow=matchMedia('(max-width:365px)')
function placeholder(){q.placeholder=narrow.matches?'Search…':'Search series or authors'}
narrow.onchange=placeholder
placeholder()
