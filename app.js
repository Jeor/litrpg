const $=s=>document.querySelector(s), tier=$('#tier'),sort=$('#sort'),q=$('input'),modal=$('dialog'),article=$('article')
const mode=$('#mode')
const names=['S','A','B','C','D','F','Provisional','Unrated'],colors=['#82334e','#de5956','#ac712b','#3c9177','#4176ae','#795caa','#47597c','#575b68']
const votes=n=>n+' vote'+(n===1?'':'s')
function group([t,n,s]){return !n?7:n<+mode.value?6:[3.5,3,2.5,2,1.5,-Infinity].findIndex(v=>score([t,n,s])>=v)}
names.forEach((t,i)=>tier.add(new Option(i<6?t+' tier':t,i)))
function score([t,n,s]){return n>0&&n<10?(s*n+21.82963496)/(n+10):s}
const clean=t=>t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'')
function node(tag,parent,text,cls){
 const e=document.createElement(tag)
 if(text!=null)e.textContent=text
 if(cls)e.className=cls
 parent.append(e)
 return e
}
function image(el,url,lazy){
 const img=node('img',el)
 img.alt=''
 if(lazy)img.loading='lazy'
 img.onerror=()=>img.remove()
 img.src=url
}
function detail(row){
 const [t,n,s,slug,img,author,book]=row
 article.replaceChildren()
 if(img)image(article,img)
 node('h2',article,t)
 if(author)node('p',article,(book&&book!==t?book+' · ':'')+author)
 node('b',article,names[group(row)]+(n>=+mode.value?' tier':'')+' · '+votes(n))
 if(n)node('p',article,(n>=+mode.value?'Weighted score '+score(row).toFixed(2):'Average vote '+s.toFixed(2))+(n<+mode.value?' · Needs '+votes(10-n)+' to qualify.':n<10?' · Provisional':''))
 const a=node('a',article,slug?'View on Hardcover ↗':'Search Hardcover ↗')
 a.href='https://hardcover.app/'+(slug?'books/'+slug:'search?q='+encodeURIComponent(t))
 a.target='_blank';a.rel='noopener noreferrer'
 modal.showModal()
}
function render(){
 const main=$('main'),term=clean(q.value)
 main.replaceChildren()
 let shown=0,total=0
 names.forEach((name,i)=>{
  if(tier.value&&+tier.value!==i)return
  const rows=books.filter(r=>group(r)===i&&(!term||clean([r[0],r[5],r[6]].join(' ')).includes(term)))
  if(!rows.length)return
  rows.sort((a,b)=>sort.value==='title'?a[0].localeCompare(b[0]):sort.value==='votes'||(i===6&&sort.value==='score')?b[1]-a[1]||score(b)-score(a):score(b)-score(a)||b[1]-a[1])
  shown+=rows.length
  const section=node('section',main),side=node('aside',section,null,i>5?'long':''),heading=node('div',side)
  side.style.setProperty('--c',colors[i])
  node('strong',heading,name)
  node('span',heading,rows.length+' series')
  const grid=node('div',section,null,i===0?'grid top':'grid')
  for(const r of rows){
   const [title,n,s,slug,img]=r
   total+=n
   const button=node('button',grid,null,'card'),cover=node('div',button,null,'cover')
   node('span',cover,title).setAttribute('aria-hidden','true')
   if(img)image(cover,img,true)
   button.append(title)
   node('small',button,votes(n)+(n>0&&n<10&&i<6?' *':''))
   button.onclick=()=>detail(r)
  }
 })
 $('#stats').textContent=shown+' series · '+total.toLocaleString('en-US')+' votes'
 if(!shown){node('p',main,'No series match these filters.');node('button',main,'Clear filters').onclick=()=>{tier.value=q.value='';render()}}
}
$('#about').onclick=()=>{
 article.innerHTML='<h2>How scoring works</h2><p>Each community vote contributes points. SS earns 6, S earns 5, A earns 4, B earns 3, C earns 2 and D earns 1. E subtracts 1 and F subtracts 2.</p><p>The spreadsheet gives every series the equivalent of 10 extra votes at the overall average of 2.183. This reduces the impact of small samples.</p><b>Weighted score thresholds</b><p>S ≥ 3.5 · A ≥ 3 · B ≥ 2.5 · C ≥ 2 · D ≥ 1.5 · F below 1.5</p><p>These bands are specific to this site. Series with 1–9 votes are provisional and default to most votes first. Choose Rank all to include these series in the tiers with an asterisk. Unrated series have no votes.</p><p>Select a title to see its score and Hardcover link. A text cover indicates missing or unverified artwork.</p>'
 modal.showModal()
}
modal.onclick=e=>{if(e.target===modal)modal.close()}
mode.onchange=()=>{tier.options[7].hidden=mode.value==='1';if(tier.value==='6')tier.value='';scrollTo(0,0);render()}
tier.onchange=sort.onchange=q.oninput=()=>{scrollTo(0,0);render()}
render()
