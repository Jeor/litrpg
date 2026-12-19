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
const count=n=>n.toLocaleString('en-US')+(n===1?' vote':' votes')
const score=([t,n,s])=>!n?0:n>=10?s:(s*n+21.82963496)/(n+10)
const level=r=>!r[1]?7:r[1]<+mode.value?6:[3.5,3,2.5,2,1.5,0].findIndex(x=>score(r)>=x)
const title=r=>r[0], author=r=>r[5]||'~'
const band=r=>r[1]>=50?'50+':r[1]>=25?'25–49':r[1]>=10?'10–24':r[1]>=5?'5–9':r[1]?'1–4':'0'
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
function hidePreview(){
 clearTimeout(openTimer)
 clearTimeout(closeTimer)
 activeCard?.classList.remove('previewing')
 activeCard?.removeAttribute('aria-describedby')
 activeCard=null
 peek.hidden=true
}
function leavePreview(){
 clearTimeout(openTimer)
 clearTimeout(closeTimer)
 closeTimer=setTimeout(hidePreview,125)
}
function bookInfo(parent,r){
 const [year,pages,description,distribution,excerpt]=previews[r[0]]
 const facts=[year,pages>0?pages.toLocaleString('en-US')+' pages':'',r[9]?'Audiobook':''].filter(Boolean)
 if(facts.length)add(parent,'div',facts.join('  ·  '),'facts')
 if(description){
  add(parent,'p',description,'synopsis')
  if(excerpt)add(parent,'small','From Hardcover','credit')
 }
 if(r[8].length)add(parent,'div',r[8].slice(0,3).join(' · '),'genres')
 if(!r[1])return
 const track=add(parent,'div',null,'distribution')
 const ranks=['SS','S','A','B','C','D','E','F']
 const palette=['#ffdf8c',...colors.slice(0,5),'#ecad85',colors[5]]
 const labels=[]
 distribution.forEach((n,i)=>{
  if(!n)return
  labels.push(ranks[i]+' × '+n)
  const piece=add(track,'span')
  piece.style.flex=n
  piece.style.background=palette[i]
 })
 track.setAttribute('aria-hidden','true')
 const legend=add(parent,'div',null,'breakdown')
 for(const label of labels)add(legend,'span',label)
}
function showPreview(card,r){
 hidePreview()
 if(modal.open||!card.isConnected||innerWidth<750)return
 const rect=card.querySelector('.cover').getBoundingClientRect()
 const top=$('nav').getBoundingClientRect().bottom+10
 const right=innerWidth-rect.right>345||rect.right<innerWidth/2
 const width=Math.min(345,(right?innerWidth-rect.right:rect.left)-16)
 if(width<265||innerHeight-top<315||rect.bottom<top||rect.top>innerHeight)return
 peek.replaceChildren()
 const box=add(peek,'div',null,'peekBody')
 box.style.setProperty('--accent',colors[level(r)])
 const label=levels[level(r)]+(level(r)<6?' tier':'')
 const bar=add(box,'div',null,'peekBar')
 add(bar,'b',label)
 add(bar,'span',r[1]?score(r).toFixed(2)+' · '+count(r[1]):'No votes')
 add(box,'h2',r[0])
 if(r[5])add(box,'div',r[5],'byline')
 if(r[6]&&clean(r[6])!==clean(r[0]))add(box,'div',r[6],'edition')
 bookInfo(box,r)
 peek.className='peek '+(right?'right':'left')
 peek.style.width=width+'px'
 peek.style.left=(right?rect.right-1:rect.left-width+1)+'px'
 peek.style.maxHeight=(innerHeight-top-12)+'px'
 peek.hidden=false
 const y=rect.top+(rect.height-peek.offsetHeight)/2
 peek.style.top=Math.max(top,Math.min(innerHeight-peek.offsetHeight-12,y))+'px'
 activeCard=card
 card.classList.add('previewing')
 card.setAttribute('aria-describedby',peek.id)
}
function bindPreview(card,r){
 card.onpointerenter=e=>{
  if(!canHover.matches||e.pointerType==='touch')return
  clearTimeout(closeTimer)
  if(activeCard===card)return
  hidePreview()
  openTimer=setTimeout(()=>showPreview(card,r),200)
 }
 card.onpointerleave=leavePreview
 card.onfocus=()=>{if(card.matches(':focus-visible'))showPreview(card,r)}
 card.onblur=hidePreview
}
peek.onpointerenter=()=>clearTimeout(closeTimer)
peek.onpointerleave=leavePreview
peek.onclick=()=>activeCard?.click()
window.addEventListener('scroll',hidePreview,{passive:true})
window.addEventListener('resize',hidePreview)
window.addEventListener('blur',hidePreview)
document.addEventListener('keydown',e=>{if(e.key==='Escape')hidePreview()})
modal.addEventListener('close',hidePreview)

function details(r){
 hidePreview()
 const [t,n,s,slug,img,a,book,src,genres]=r
 article.replaceChildren()
 cover(article,r,false)
 add(article,'h2',t)
 if(a)add(article,'p',(book&&book!==t?book+' · ':'')+a)
 const label=levels[level(r)]+(level(r)<6?' tier':'')
 add(article,'b',label+' · '+count(n)).style.color=colors[level(r)]
 if(n)add(article,'p','Weighted score '+score(r).toFixed(2)+(n<10?' · Provisional':''))
 bookInfo(article,r)
 const link=add(article,'a',slug?'View on Hardcover ↗':'Search Hardcover ↗')
 link.href='https://hardcover.app/'+(slug?'books/'+slug:'search?q='+encodeURIComponent(t))
 link.target='_blank';link.rel='noopener noreferrer'
 if(src)add(article,'small','Cover from '+src)
 modal.showModal()
}
function matches(r){
 const n=r[1],v=votes.value
 return (!tier.value||levels[level(r)]===tier.value)&&(!genre.value||r[8].includes(genre.value))&&(!format.value||r[9])&&(!v||(v==='low'?n>0&&n<10:v==='zero'?!n:n>=+v))
}
let compact=false
function render(){
 hidePreview()
 const main=$('main'),jumps=$('#jumps'),term=clean(q.value)
 main.replaceChildren();jumps.replaceChildren()
 const rows=books.filter(r=>matches(r)&&terms.get(r).includes(term))
 const byScore=(a,b)=>score(b)-score(a)||b[1]-a[1]
 rows.sort([byScore,(a,b)=>b[1]-a[1]||byScore(a,b),(a,b)=>title(a).localeCompare(title(b)),(a,b)=>author(a).localeCompare(author(b))][sort.selectedIndex])
 const groups=new Map()
 for(const r of rows){const k=key(r);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 const order=[levels,buckets][group.selectedIndex]
 const keys=[...groups.keys()].sort((a,b)=>order?order.indexOf(a)-order.indexOf(b):a.localeCompare(b))
 const active=[tier,votes,genre,format,mode].filter(el=>el.selectedIndex).length
 $('#filters span').textContent=active||''
 const params=new URLSearchParams()
 for(const el of document.querySelectorAll('select'))if(el.selectedIndex)params.set(el.id,el.value)
 if(q.value)params.set('q',q.value)
 if(compact)params.set('view','list')
 if(location.protocol.startsWith('http'))history.replaceState(null,'',location.pathname+(params.size?'?'+params:''))
 $('#stats').textContent=rows.length+(rows.length!==books.length?' of '+books.length:'')+' series  ·  '+count(rows.reduce((s,r)=>s+r[1],0))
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
 const shelf=add(section,'div',null,'shelf')
 for(const r of rs){
 const card=add(shelf,'button',null,'card')
 cover(card,r)
 const copy=add(card,'span',null,'copy')
 add(copy,'b',r[0])
 if(r[5])add(copy,'span',r[5],'author')
 const meta=add(card,'span',null,'meta')
 if(group.selectedIndex!==0)add(meta,'b',levels[level(r)]).style.color=colors[level(r)]
 if(r[1])add(meta,'span',score(r).toFixed(2)+(r[1]<10?'*':''))
 add(meta,'span',count(r[1]))
 bindPreview(card,r)
 card.onclick=()=>details(r)
 }
 }
 if(!rows.length){add(main,'h2','No series match these filters.');add(main,'button','Clear search and filters').onclick=reset}
}
function panel(open){
 $('#panel').hidden=!open
 $('#filters').setAttribute('aria-expanded',String(open))
}
function refresh(){
 tier.options[7].hidden=mode.value==='1'
 if(mode.value==='1'&&tier.value==='Provisional')tier.value=''
 scrollTo(0,0);render()
}
function reset(){q.value='';for(const el of document.querySelectorAll('select'))el.selectedIndex=0;refresh()}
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
 article.innerHTML='<h2>How scoring works</h2><p>Each community vote contributes points. SS earns 6, S earns 5, A earns 4, B earns 3, C earns 2 and D earns 1. E subtracts 1 and F subtracts 2.</p><p>The spreadsheet gives every series the equivalent of 10 extra votes at the overall average of 2.183. This reduces the impact of small samples.</p><b>Weighted score thresholds</b><p>S ≥ 3.5 · A ≥ 3 · B ≥ 2.5 · C ≥ 2 · D ≥ 1.5 · F below 1.5</p><p>These bands are specific to this site. Series with 1–9 votes are provisional until they reach 10 votes. Rank all includes them with an asterisk. The spreadsheet’s 10-vote minimum puts them in a separate group. Unrated series have no votes.</p><p>Select a title to see its score and Hardcover link. A text cover indicates missing or unverified artwork.</p>'
 modal.showModal()
}
modal.onclick=e=>{if(e.target===modal)modal.close()}


const params=new URLSearchParams(location.search)
for(const el of document.querySelectorAll('select')){
 if([...el.options].some(o=>o.value===params.get(el.id)))el.value=params.get(el.id)
}
q.value=params.get('q')||''
if(params.get('view')==='list')$('#list').click()
else refresh()
const narrow=matchMedia('(max-width:365px)')
function placeholder(){q.placeholder=narrow.matches?'Search…':'Search series or authors'}
narrow.onchange=placeholder
placeholder()
