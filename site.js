'use strict'
const $ = (selector, root=document) => root.querySelector(selector)
const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector))
const on = (selector,type,handler) => $$(selector).forEach(el=>el.addEventListener(type,handler))
const setText = (node,text) => {node.textContent=text; return node}
const normal = (str='') => str.toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]+/g,' ').trim()
function matches(haystack,needle){
 const text=normal(haystack)
 const tight=text.replaceAll(' ','')
 return terms(needle).every(word=>{
  if(word==='то'||word==='сто')return text.split(' ').includes(word)
  return text.includes(word)||(word.length>2&&tight.includes(word))
 })
}
const jobTerms=new Map([
 ['поменять','замена'],['заменить','замена'],['сменить','замена'],['менять','замена'],['масло','масл'],
 ['колодки','колод'],['колодок','колод'],['диски','диск'],['тормозные','тормозн'],
 ['диагностировать','диагностика'],['проверить','проверк']
])
function terms(str){
 const words=normal(str).split(' ')
 const filtered=words.filter(w=>!['в','на','для','по','и','ярославль','ярославле','цена','стоимость','сколько','стоит','когда','как','часто'].includes(w))
 return (filtered.length?filtered:words).map(word=>jobTerms.get(word)||word)
}
const menu=$('#menu')
const search=$('#search')
const field=$('input',search)
// Reserve a gutter only if this browser actually uses a full-width scrollbar.
if(innerWidth>document.documentElement.clientWidth)document.documentElement.classList.add('classic-scrollbar')
function openModal(id){
 const dialog=document.getElementById(id)
 if(!dialog||dialog.open)return
 $('dialog[open]')?.close()
 dialog.showModal()
 if(id==='search'){
   field.focus()
   loadSearch()
 }
 if(id==='privacy')updateSettings()
}
on('[data-open]','click',event=>openModal(event.currentTarget.dataset.open))
on('[data-close]','click',event=>event.currentTarget.closest('dialog').close())
on('dialog','click',event=>{
 if(event.target===event.currentTarget){
   const b=event.target.getBoundingClientRect()
   if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)event.target.close()
 }
})
on('#menu a','click',()=>menu.close())
on('[data-book]','click',event=>{
 event.preventDefault()
 const modal=$('#booking')
 let topic=event.currentTarget.dataset.book
 if(event.currentTarget.closest('.service-content')){
  const section=$('[data-group]:not([hidden]) h2',serviceCatalog)
  topic=[section?.textContent,chosen?.name].filter(Boolean).join(' · ')||topic
 }
 const genericQuote=topic==='Расчёт стоимости работ'
 const quote=genericQuote||event.currentTarget.hasAttribute('data-quote')
 setText($('#booking-title'),quote?'Уточнить стоимость':'Запись в сервис')
 const subject=$('.subject',modal)
 subject.hidden=!topic||genericQuote
 setText(subject,topic)
 const msg=(quote?'Здравствуйте! Хочу узнать стоимость ремонта.':'Здравствуйте! Хочу записаться в ЯрТехСТО.')+(topic&&!genericQuote?' Интересует '+topic+'.':'')
 const tg=$('[data-telegram]',modal)
 tg.href=tg.dataset.telegram+'?text='+encodeURIComponent(msg)
 const email=$('[data-email]',modal)
 email.href='mailto:'+email.dataset.email+'?subject='+encodeURIComponent(quote?topic:'Запись в ЯрТехСТО')+'&body='+encodeURIComponent(msg)
 openModal('booking')
})

const navigation=$('.navigation')
const hoverMenu=matchMedia('(hover: hover) and (pointer: fine)')
let openButton=null,hoverTimer,leaveTimer
function cancelNavTimers(){
 clearTimeout(hoverTimer)
 clearTimeout(leaveTimer)
}
function closeNav(){
 cancelNavTimers()
 if(!openButton)return
 openButton.setAttribute('aria-expanded','false')
 openButton.nextElementSibling.hidden=true
 openButton=null
}
function showNav(button){
 cancelNavTimers()
 if(openButton===button)return
 closeNav()
 openButton=button
 button.setAttribute('aria-expanded','true')
 button.nextElementSibling.hidden=false
}
for(const button of $$('.nav-toggle')){
 const item=button.parentElement
 item.addEventListener('pointerenter',event=>{
  if(!hoverMenu.matches||event.pointerType==='touch')return
  cancelNavTimers()
  hoverTimer=setTimeout(()=>showNav(button),openButton?55:95)
 })
 item.addEventListener('pointerleave',event=>{
  if(event.pointerType==='touch')return
  cancelNavTimers()
  leaveTimer=setTimeout(()=>{
   if(!openButton?.nextElementSibling.contains(document.activeElement))closeNav()
  },190)
 })
 button.addEventListener('click',()=>openButton===button?closeNav():showNav(button))
 item.addEventListener('keydown',event=>{
  if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return
  event.preventDefault()
  showNav(button)
  const links=$$('a',button.nextElementSibling)
  const at=links.indexOf(document.activeElement)
  const next=event.key==='ArrowDown'?at+1:(at<0?links.length:at)-1
  links[(next+links.length)%links.length].focus()
 })
}
navigation?.addEventListener('pointerleave',()=>clearTimeout(hoverTimer))
hoverMenu.addEventListener('change',closeNav)
document.addEventListener('click',e=>{if(!e.target.closest('.nav-toggle'))closeNav()})
document.addEventListener('focusin',e=>{if(!openButton?.parentElement.contains(e.target))closeNav()})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  const open=openButton
  closeNav()
  if(open)open.focus({preventScroll:true})
 }
 if((e.key==='/'||(e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey)))&&!$('dialog[open]')&&!e.target.matches('input,textarea,select')){
  e.preventDefault();openModal('search')
 }
})
const motion=matchMedia('(prefers-reduced-motion: no-preference)')
const hero=$('.hero')
if(hero){
 const slides=$$('.hero-photos img',hero),previews=$$('[data-preview]',hero)
 const button=$('[data-playback]',hero), index=$('.slide-number',hero)
 const timer=$('.timer circle',hero)
 let current=0,visible=false,enabled=motion.matches,cycle,queued=0
 const duration=6000
 // Freeze the outgoing photo until the crossfade is complete.
 const cameras=slides.map(()=>null)
 slides.forEach((img,i)=>img.addEventListener('transitionend',event=>{
  if(event.propertyName==='opacity'&&i!==current){cameras[i]?.cancel();cameras[i]=null}
 }))
 function cameraPlayback(running){
  const shot=cameras[current]
  if(!running||!motion.matches){shot?.pause();return}
  if(!shot){
   cameras[current]=slides[current].animate([{transform:'scale(1)'},{transform:'scale(1.03)'}],{duration:duration+800,fill:'forwards'})
  }else if(shot.playState==='paused')shot.play()
 }
 function playback(){
  const running=enabled&&visible&&!document.hidden&&!$('dialog[open]')&&!$('.nav-toggle[aria-expanded=true]')
  cameraPlayback(running)
  button.classList.toggle('paused',!enabled)
  button.setAttribute('aria-label',enabled?'Остановить показ':'Включить показ')
  index.setAttribute('aria-live',enabled?'off':'polite')
  if(!running){cycle?.pause();return}
  if(cycle){cycle.play();return}
  cycle=timer.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration,fill:'forwards'})
  cycle.onfinish=()=>show(current+1,true)
 }
 function show(position,auto=false){
  const next=(position+slides.length)%slides.length
  const serial=++queued
  if(next===current)return
  function commit(){
   if(serial!==queued)return
   if(auto&&(!enabled||!visible||document.hidden||$('dialog[open]')||openButton)){
    cycle?.cancel();cycle=null;playback();return
   }
   if(cycle){cycle.onfinish=null;cycle.cancel();cycle=null}
   if(slides[next].naturalWidth){
    slides[current].setAttribute('aria-hidden','true')
    previews[current].setAttribute('aria-current','false')
    cameras[current]?.pause()
    current=next
    cameras[current]?.cancel()
    cameras[current]=null
    hero.dataset.frame=String(current)
    slides[current].setAttribute('aria-hidden','false')
    previews[current].setAttribute('aria-current','true')
    index.setAttribute('aria-label','Фото '+(current+1)+' из '+slides.length+'. '+previews[current].getAttribute('aria-label'))
    setText(index,String(current+1).padStart(2,'0'))
   }
   playback()
  }
  if(slides[next].complete)commit()
  else slides[next].decode().then(commit,commit)
 }
 function slide(delta){show(current+delta)}
 button.addEventListener('click',()=>{enabled=!enabled;playback()})
 on('[data-slide]','click',event=>slide(Number(event.currentTarget.dataset.slide)))
 on('[data-preview]','click',event=>show(Number(event.currentTarget.dataset.preview)))
 on('.slider','keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault()
   slide(e.key==='ArrowLeft'?-1:1)
  }
 })
 hero.addEventListener('focusin',e=>{
  if(e.target.matches(':focus-visible')&&e.target!==button){enabled=false;playback()}
 })
 motion.addEventListener('change',()=>{enabled=motion.matches;playback()})
 document.addEventListener('visibilitychange',playback)
 const overlays=new MutationObserver(playback)
 for(const el of $$('dialog,.nav-toggle'))overlays.observe(el,{attributes:true,attributeFilter:['open','aria-expanded']})
 const observer=new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting&&entry.intersectionRatio>=.12
   playback()
 },{threshold:[0,.12]})
 observer.observe(hero)
 horizontalSwipe(hero,slide)
 playback()
}
// Follow direct fragment links immediately. Enable smooth scroll for in-page navigation.
window.addEventListener('pageshow',()=>requestAnimationFrame(()=>document.documentElement.classList.add('scroll-ready')),{once:true})
const ease='cubic-bezier(.22,.72,.26,1)'
const entrances=new Map()
function reveal(element,delay=0,shift=10,duration=330){
 if(!motion.matches||!element?.animate)return
 entrances.get(element)?.cancel()
 const frames=shift?
  [{opacity:0,transform:'translate3d(0,'+shift+'px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}]:
  [{opacity:0},{opacity:1}]
 const animation=element.animate(frames,{duration,delay,easing:ease,fill:'backwards'})
 entrances.set(element,animation)
 animation.onfinish=()=>entrances.delete(element)
}
if('IntersectionObserver' in window&&motion.matches){
 // Read geometry supplied by the observer, without forcing a layout between animations.
 const entered=new IntersectionObserver(entries=>{
   const rows=new Map()
   for(const {target,isIntersecting,boundingClientRect} of entries){
    if(!isIntersecting)continue
    entered.unobserve(target)
    target.classList.remove('waiting-for-entry')
    if(boundingClientRect.bottom<0||target.contains(document.activeElement))continue
    const row=Math.round(boundingClientRect.top)
    const index=rows.get(row)||0
    rows.set(row,index+1)
    const still=target.matches('.model,.brand,.make-line a,.row,.map,.model-columns section,.selection-title,.model-picker .section-head')
    const delay=Math.min(index,5)*36
    reveal(target,delay,still?0:12,still?420:520)
    if(target.matches('.brand'))reveal($('.brand-label',target),delay+60,0,410)
   }
 },{rootMargin:'0px 0px 28px 0px'})
 for(const el of $$('.section-head,.make-line a,.specialty,.brand,.job,.about>p,.review-track,.review-score,.tour-nav,.tour-grid:not([hidden]) .shot:not([hidden]),.split details,.contact-grid>div,.model,.price-rows .row,.benefits li,.quote,.selection-title,.legal section,.foot-top,.visit-note,.topics a,.symptoms a,.service-scope,.service-answer,.model-columns section')){
  el.classList.add('waiting-for-entry')
  entered.observe(el)
 }
 document.addEventListener('focusin',event=>{
  for(const [item,animation] of entrances)if(item.contains(event.target)||item.parentElement===event.target)animation.finish()
 })
 motion.addEventListener('change',()=>{
  if(motion.matches)return
  entered.disconnect()
  for(const el of $$('.waiting-for-entry'))el.classList.remove('waiting-for-entry')
  for(const animation of entrances.values())animation.finish()
 })
}
// Each symptom remains a direct link even without scripting or hover.
for(const section of $$('.symptoms')){
 const links=$$('.symptom-links a',section)
 const photos=$$('.diagnostic-preview img',section)
 const tips=$$('.intake-tip p',section)
 function preview(index){
  if(links[index].classList.contains('current'))return
  for(const list of [links,photos,tips]){
   list.forEach((element,i)=>element.classList.toggle('current',i===index))
  }
  if(motion.matches)reveal(tips[index],0,4,210)
 }
 links.forEach((link,index)=>{
  link.addEventListener('focus',()=>preview(index))
  link.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')preview(index)})
 })
}
function horizontalSwipe(element,action){
 let start
 element.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
 element.addEventListener('touchend',e=>{
  if(!start)return
  const dx=e.changedTouches[0].clientX-start.clientX
  const dy=e.changedTouches[0].clientY-start.clientY
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.6)action(dx>0?-1:1)
  start=null
 },{passive:true})
}
const box=$('#lightbox')
let photos=[],photoIndex=0,frameNumber=0
function showPhoto(index){
 const stamp=++frameNumber
 photoIndex=(index+photos.length)%photos.length
 const {photo,caption}=photos[photoIndex].dataset
 const src='/yar/img/'+photo+'.webp'
 const image=new Image()
 const old=$('img',box)
 image.alt=caption
 image.src=src
 setText($('figcaption',box),caption)
 setText($('[data-counter]',box),photos.length>1?(photoIndex+1)+' / '+photos.length:'')
 $$('[data-step]',box).forEach(button=>button.hidden=photos.length===1)
 if(!box.open){old?.remove();openModal('lightbox')}
 image.decode().then(()=>{
  if(stamp!==frameNumber)return
  const current=$('img',box)
  if(current)current.replaceWith(image)
  else $('figure',box).prepend(image)
  if(motion.matches)image.animate([{opacity:.25,transform:'scale(.985)'},{opacity:1,transform:'scale(1)'}],{duration:300,easing:ease})
 }).catch(()=>{
  if(stamp===frameNumber)setText($('figcaption',box),'Не удалось загрузить фото. Откройте его ещё раз.')
 })
}
on('[data-photo]','click',e=>{
 const button=e.currentTarget
 const parent=button.closest('[data-album]')
 photos=parent?$$('[data-photo]',parent):[button]
 showPhoto(photos.indexOf(button))
})
on('[data-step]','click',e=>showPhoto(photoIndex+Number(e.currentTarget.dataset.step)))
box.addEventListener('keydown',e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();showPhoto(photoIndex+(e.key==='ArrowRight'?1:-1))}
})
horizontalSwipe(box,delta=>showPhoto(photoIndex+delta))
on('[data-view-all]','click',e=>{
 const tour=e.currentTarget.closest('.tour')
 photos=$$('[data-photo]',tour)
 showPhoto(photos.indexOf($('.tour-grid:not([hidden]) [data-photo]',tour)))
})
on('[data-set]','click',e=>{
 const button=e.currentTarget,tour=button.closest('.tour')
 if(button.getAttribute('aria-pressed')==='true')return
 $$('[data-set]',tour).forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
 $$('.tour-grid',tour).forEach((grid,i)=>{
  grid.hidden=i!==Number(button.dataset.set)
  if(!grid.hidden)$$('.shot:not([hidden])',grid).forEach((card,j)=>reveal(card,Math.min(j,4)*46,10,480))
 })
})
let items,request
async function getIndex(){
 if(items)return items
 try{
  request??=fetch('/yar/search.json').then(response=>{
   if(!response.ok)throw Error()
   return response.json()
  })
  items=await request
  return items
 }finally{request=null}
}
async function loadSearch(){
 if(!items){
  setText($('p',search),'Загрузка каталога…')
  try{
   await getIndex()
  }catch{
   setText($('p',search),'Не удалось загрузить каталог. Закройте поиск и попробуйте ещё раз.')
   return
  }
 }
 renderSearch()
}
// Split a car + job query without storing or transmitting the visitor's text.
function withModel(term){
 const words=terms(term)
 if(words.length<2)return []
 const cars=[]
 for(const item of items){
  if(item.kind!=='Модель')continue
  const tokens=normal(item.name+' '+item.keys).split(' ')
  const specific=normal(item.name).split(' ').slice(1).concat(normal(item.keys).split(' ').slice(1))
  const carWords=words.filter(w=>tokens.includes(w))
  const rest=words.filter(w=>!tokens.includes(w))
  if(rest.length===1&&['ремонт','обслуживание','сервис','автосервис','то'].includes(rest[0]))continue
  if(!rest.length||!carWords.some(w=>w.length>1&&specific.includes(w)))continue
  cars.push({item,rest,count:carWords.length})
 }
 if(!cars.length){
  // When the make is known but the model isn't, preselect just that make.
  for(const brand of items){
   if(brand.kind!=='Марка'||!brand.emblem)continue
   const names=[normal(brand.name),normal(brand.keys).split(' ')[0]]
   const query=' '+words.join(' ')+' '
   const name=names.find(n=>n&&query.includes(' '+n+' '))
   if(!name)continue
   const task=query.replace(' '+name+' ',' ').trim()
   if(!task||['ремонт','обслуживание','сервис','автосервис','то'].includes(task))continue
   const jobs=items.filter(i=>i.kind==='Услуга'&&matches(i.name+' '+i.keys,task))
   if(jobs.length)return jobs.sort((a,b)=>Number(matches(b.name,task))-Number(matches(a.name,task))).map(job=>({
     name:job.name+' · '+brand.name,url:job.url+'?make='+brand.emblem,emblem:brand.emblem,kind:'Запись'
   }))
  }
  return []
 }
 const best=Math.max(...cars.map(c=>c.count))
 const results=[]
 for(const {item,rest,count} of cars){
  if(count!==best)continue
  const slug=new URL(item.url,location.origin).searchParams.get('auto')
  for(const s of items){
   if(s.kind!=='Услуга'||!matches(s.name+' '+s.keys,rest.join(' ')))continue
   results.push({name:s.name+' · '+item.name,url:withCar(s.url,slug),photo:item.photo,kind:'Запись',rank:(matches(s.name,rest.join(' '))?2:0)+(s.url.includes('/gear-check/')&&rest.includes('диагностика')?1:0)})
  }
 }
 return results.sort((a,b)=>b.rank-a.rank).slice(0,12)
}
function emblem(id){
 // Reuse the pre-cropped version in the navigation. IDs come from the local catalogue.
 const node=$$('#nav-1 [data-emblem]').find(mark=>mark.dataset.emblem===id)?.cloneNode(true)
 if(node)$('img',node).loading='eager'
 return node
}
function renderSearch(){
 if(!items)return
 const term=normal(field.value)
 const results=$('.results',search)
 const found=term?items.filter(i=>matches(i.name+' '+i.keys,term)).sort((a,b)=>weight(b)-weight(a)):['/yar/uslugi/maintenance/','/yar/uslugi/scan/','/yar/uslugi/oil-engine/','/yar/uslugi/alignment/','/yar/uslugi/suspension/','/yar/marki/bmw/','/yar/#contacts'].map(url=>items.find(i=>i.url===url))
 function weight(i){
  const name=normal(i.name)
  if(i.kind==='Услуга'){
   const phrase=terms(term).join(' ')
   if(terms(name).join(' ')===phrase)return 6
   if(i.url.endsWith('/abs-check/')&&/горит|лампа/.test(term))return 5
   if(matches(name,term))return 4.5
   if(phrase.length>3&&(' '+normal(i.keys)+' ').includes(' '+term+' '))return 4
   if(phrase.length>3&&(' '+normal(i.keys)+' ').includes(' '+phrase+' '))return 3.5
   return 1
  }
  if(name===term||i.kind==='Марка'&&normal(i.keys).split(' ')[0]===term)return 5
  if(i.kind==='Модель'&&(name.endsWith(' '+term)||normal(i.keys).split(' ').includes(term)))return 4
  if(name.startsWith(term))return 3
  return name.includes(term)?2:0
 }
 let exactVehicle=false
 const vehicleTerm=terms(term).join(' ').replace(/^(ремонт|техобслуживание|обслуживание|диагностика|сервис|автосервис|то) /,'')
 if(term&&vehicleTerm){
  const exact=items.find(i=>i.kind==='Марка'&&(normal(i.name)===vehicleTerm||normal(i.keys).split(' ')[0]===vehicleTerm))
   ||items.find(i=>i.kind==='Модель'&&(normal(i.name)===vehicleTerm||normal(i.name).replace(/^lada /,'ваз ')===vehicleTerm))
  if(exact){
   exactVehicle=true
   const page=exact.kind==='Модель'?items.find(i=>i.kind==='Обслуживание'&&i.photo===exact.photo):null
   const preferred=page||exact
   if(found.includes(preferred))found.splice(found.indexOf(preferred),1)
   found.unshift(preferred)
  }
 }
 if(term&&!exactVehicle&&!found.some(i=>['Услуга','Модель','Марка'].includes(i.kind)))found.unshift(...withModel(term))
 if(term&&!found.length&&/^(ремонт|техобслуживание|обслуживание|диагностика|сервис|автосервис|то) /.test(term)){
  const carTerm=term.slice(term.indexOf(' ')+1)
  found.push(...items.filter(i=>['Марка','Модель'].includes(i.kind)&&matches(i.name+' '+i.keys,carTerm)))
 }
 setText($('p',search),!term?'Часто ищут':found.length?'Найдено '+found.length:'Совпадений нет. Попробуйте другую модель или название услуги.')
 results.replaceChildren(...found.filter(Boolean).map(i=>{
  const a=document.createElement('a')
  a.className='row'
  a.href=i.kind==='Услуга'&&chosen?withCar(i.url,chosen.slug):i.url
  const mark=i.emblem?emblem(i.emblem):i.group?$$('#nav-0 a').find(link=>link.hash==='#'+i.group)?.querySelector('svg')?.cloneNode(true):null
  if(mark)a.append(mark)
  else if(i.photo){
   const image=new Image(74,46)
   image.loading='lazy'
   image.alt=''
   image.src=i.photo
   a.append(image)
  }
  const label=setText(document.createElement('span'),i.name)
  if(i.extra)label.append(setText(document.createElement('small'),i.extra))
  a.append(label,setText(document.createElement('em'),i.kind))
  a.addEventListener('click',event=>{
    search.close()
    if(i.kind==='Модель'&&a.pathname===location.pathname){
     const slug=new URL(a.href).searchParams.get('auto')
     const target=$$('[data-auto]').find(el=>el.dataset.auto===slug)
     if(target){event.preventDefault();target.click()}
    }
  })
  return a
 }))
 
 search.scrollTop=0
}
field.addEventListener('input',renderSearch)
field.addEventListener('keydown',e=>{
 const first=$('.results a',search)
 if(e.key==='Enter')first?.click()
 if(e.key==='ArrowDown'){e.preventDefault();first?.focus()}
})
search.addEventListener('keydown',e=>{
 const a=e.target.closest('.results a')
 if(!a)return
 if(e.key==='ArrowDown'){e.preventDefault();a.nextElementSibling?.focus()}
 if(e.key==='ArrowUp'){e.preventDefault();(a.previousElementSibling||field).focus()}
})
for(const catalog of $$('[data-catalog]')){
 const input=$('[data-filter]',catalog)
 const rows=$$('[data-match]',catalog)
 const modelMatches=$('.model-matches',catalog)
 async function matchCars(){
  const term=normal(input.value)
  modelMatches.hidden=true
  if(term.length<2)return
  let data
  try{data=await getIndex()}catch{return}
  if(term!==normal(input.value))return
  const hits=data.filter(i=>i.kind==='Модель'&&matches(i.name+' '+i.keys,term))
    .sort((a,b)=>Number(normal(b.name)===term)-Number(normal(a.name)===term))
  if(!hits.length||hits.length>10)return
  $('.nothing',catalog).hidden=true
  const heading=setText(document.createElement('h2'),'Услуги по моделям')
  const list=document.createElement('div')
  for(const car of hits){
   const a=document.createElement('a')
   a.href=data.find(i=>i.kind==='Обслуживание'&&i.photo===car.photo)?.url||car.url
   if(car.photo){
    const img=new Image()
    img.alt=''
    img.src=car.photo
    a.append(img)
   }
   a.append(setText(document.createElement('span'),car.name))
   list.append(a)
  }
  modelMatches.replaceChildren(heading,list)
  modelMatches.hidden=false
  
 }
 if(modelMatches)input.addEventListener('keydown',e=>{
   if(!modelMatches.hidden&&e.key==='Enter')$('a',modelMatches)?.click()
 })
 function filter(){
  let count=0
  for(const row of rows){
   row.hidden=!matches(row.dataset.match,input.value)
   if(!row.hidden)count++
  }
  $('.nothing',catalog).hidden=count>0
  if(modelMatches)matchCars()
  const photos=$('.process',catalog)
  if(photos)photos.hidden=!!input.value.trim()
 }
 input.addEventListener('input',filter)
 $('[data-reset]',catalog).addEventListener('click',()=>{input.value='';filter();input.focus()})
 window.addEventListener('pageshow',filter)
}

const serviceCatalog=$('[data-services]')
if(serviceCatalog){
 const input=$('[data-filter]',serviceCatalog)
 const groups=$$('[data-group]',serviceCatalog)
 const overview=$$('[data-overview]',serviceCatalog)
 const controls=$('.catalog-controls',serviceCatalog)
 const all=$('[data-all]',controls)
 const state=$('[data-count]',controls)
 const navigation=$('.service-menu',serviceCatalog)
 const shortcuts=$$('.service-link,[href="#prices"]',navigation)
 const prices=$('#prices',serviceCatalog)
 const issues=$('#trouble-heading',serviceCatalog)
 const carResults=$('[data-car-results]',serviceCatalog)
 let version=0
 async function findVehicleJobs(query,ticket){
  try{
   await getIndex()
   if(ticket!==version)return
   const list=withModel(query)
   let label='Найдено услуг — '+list.length
   if(!list.length){
    const term=terms(query).join(' ').replace(/^(ремонт|техобслуживание|обслуживание|сервис|автосервис|то) /,'')
    if(!term)return
    const make=items.find(i=>i.kind==='Марка'&&(normal(i.name)===term||normal(i.keys).split(' ')[0]===term))
    if(make)list.push(make)
    const models=items.filter(i=>i.kind==='Модель'&&matches(i.name+' '+i.keys,term))
    const exact=models.find(i=>normal(i.name)===term)
    for(const car of exact?[exact]:models){
     list.push(items.find(i=>i.kind==='Обслуживание'&&i.photo===car.photo)||car)
    }
    if(!list.length)return
    label='Услуги по автомобилю'
   }
   carResults.replaceChildren(...list.map(result=>{
    const a=document.createElement('a')
    a.className='row'
    a.href=result.url
    if(result.emblem){
     const mark=emblem(result.emblem)
     if(mark)a.append(mark)
    }
    if(result.photo){
     const photo=new Image(88,50)
     photo.loading='lazy'
     photo.alt=''
     photo.src=result.photo
     a.append(photo)
    }
    a.append(setText(document.createElement('span'),result.name))
    return a
   }))
   carResults.hidden=false
   $('.nothing',serviceCatalog).hidden=true
   setText(state,label)
  }catch{ /* The HTML catalogue still works offline. */ }
 }
 function render(){
  const query=input.value.trim()
  version++
  carResults.hidden=true
  const current=groups.find(g=>g.id===location.hash.slice(1))
  const browsing=!current&&!query
  for(const el of overview)el.hidden=!browsing
  controls.hidden=browsing
  serviceCatalog.classList.toggle('viewing-group',!!current&&!query)
  for(const a of shortcuts){
   if(!query&&a.hash==='#'+(current||prices).id)a.setAttribute('aria-current','location')
   else a.removeAttribute('aria-current')
  }
  $('.symptoms',serviceCatalog).hidden=!!query
  $('.quote',serviceCatalog).hidden=!!query
  $('.quote p',serviceCatalog).hidden=!!current&&!$('.row strong',current)
  serviceCatalog.classList.toggle('searching',!!query)
  let count=0
  for(const group of groups){
   let hits=0
   for(const link of $$('[data-match]',group)){
    link.hidden=!!query&&!matches(link.dataset.match,query)
    if(!link.hidden)hits++
   }
   for(const block of $$('.service-block',group))block.hidden=!$('[data-match]:not([hidden])',block)
   group.hidden=query?!hits:group!==current
   if(!group.hidden)count+=hits
  }
  $('.nothing',serviceCatalog).hidden=!query||count>0
  setText(state,query&&count?'Найдено услуг — '+count:'')
  if(!count&&normal(query).length>=2)findVehicleJobs(query,version)
  return current
 }
 function showDirection(focus=false){
  input.value=''
  const active=render()
  const jump=location.hash==='#prices'?prices:location.hash==='#trouble-heading'?issues:null
  if(jump){
   if(jump===issues||jump.getBoundingClientRect().top<$('.main-header').offsetHeight||jump.offsetTop>innerHeight/2)
    jump.scrollIntoView({block:'start',behavior:focus&&motion.matches?'smooth':'instant'})
   if(focus)($('h2',jump)||jump).focus({preventScroll:true})
   return
  }
  if(active||focus){
   const top=$('.service-browser',serviceCatalog).getBoundingClientRect().top
   if(!active||!navigation.offsetWidth||top<$('.main-header').offsetHeight)
    window.scrollTo({top:0,behavior:'instant'})
   if(focus)(active?$('h2',active):$('.service-link',navigation)).focus({preventScroll:true})
   reveal(active||navigation,0,6,240)
  }
 }
 // Keep direct links from the header and brand pages, including ?auto=...
 document.addEventListener('click',event=>{
  const link=event.target.closest('a')
  if(!link||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.origin!==location.origin||link.pathname!==location.pathname)return
  if(link!==all&&!navigation.contains(link)&&!groups.some(g=>'#'+g.id===link.hash))return
  event.preventDefault()
  closeNav()
  if(location.hash!==link.hash)history.pushState(null,'',location.pathname+location.search+link.hash)
  showDirection(true)
 })
 window.addEventListener('hashchange',()=>showDirection())
 window.addEventListener('pageshow',render)
 input.addEventListener('input',render)
 input.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!carResults.hidden)$('a',carResults)?.click()
 })
 $('[data-reset]',serviceCatalog).addEventListener('click',()=>{input.value='';render();input.focus()})
 showDirection()
}
// A model is scoped to the current URL. The booking links work without storage.
let chosen
const picker=$('.model-picker')
const makeSelect=$('[data-choose-make]'),modelSelect=$('[data-choose-model]')
// Wheel centres, rolling radii and mask sizes are measured per photograph.
// Use a single animation clock for translation and rotation: angle = travel / radius.
function roll(node,entering){
 const image=$('img',node)
 if(!motion.matches||document.hidden||!image?.naturalWidth||!node.animate)return Promise.resolve()
 const width=image.naturalWidth,height=image.naturalHeight
 const distance=1.08 // car lengths, enough to clear the edge of the lane
 const timing=entering?
   {duration:840,easing:'cubic-bezier(.16,.42,.36,1)',fill:'both'}:
   {duration:510,easing:'cubic-bezier(.48,0,.79,.51)',fill:'both'}
 const tracks=[]
 function move(element,unit){
  const frames=entering?[unit(distance),unit(0)]:[unit(0),unit(-distance)]
  tracks.push(element.animate({transform:frames},timing))
 }
 const axes=image.dataset.axles?.split(' ').map(value=>width*Number(value)/10000)
 if(axes?.length===6)for(const i of [0,3]){
  const cx=axes[i],radius=axes[i+1],r=axes[i+2]
  const x=cx-r,y=height-radius-r
  const rim=document.createElement('span')
  rim.className='tyre'
  Object.assign(rim.style,{
   left:x/width*100+'%',top:y/height*100+'%',width:2*r/width*100+'%',
   backgroundImage:'url("'+image.src+'")',backgroundSize:width/(2*r)*100+'% auto',
   backgroundPosition:x/(width-2*r)*100+'% '+y/(height-2*r)*100+'%'
  })
  node.append(rim)
  move(rim,t=> 'rotate('+(t*width/radius)+'rad)')
 }
 move(node,t=>'translate3d('+(t*100)+'%,0,0)')
 return Promise.all(tracks.map(a=>a.finished.catch(()=>{}))).then(()=>{
  for(const a of tracks)a.cancel()
  for(const rim of $$('.tyre',node))rim.remove()
 })
}

function vehicleLane(lane){
 if(!lane)return null
 const node=lane.firstElementChild
 const initial=$('img',node)
 const original=initial&&{photo:initial.getAttribute('src'),image:initial}
 let current=original,ready=original,started=false,running=false,away=false,requested=original
 function park(car){
  // Inline form previews are optional. Keep the two page slots even on a failed request.
  if(lane.hasAttribute('data-service-car'))lane.hidden=!car
  current=car
  if(car)node.replaceChildren(car.image)
  else node.replaceChildren()
 }
 const visible=()=>{
  const rect=lane.getBoundingClientRect()
  return rect.bottom>0&&rect.top<innerHeight
 }
 // Keep the last decoded choice. Never interrupt a car halfway across the road.
 async function advance(){
  if(running)return
  running=true
  try{
   while(ready!==current||away){
    if(current&&!away&&visible())await roll(node,false)
    if(current!==ready)park(ready)
    away=false
    if(current&&visible())await roll(node,true)
   }
  }finally{running=false}
 }
 function finish(){
  node.getAnimations?.({subtree:true}).forEach(a=>a.finish())
 }
 motion.addEventListener('change',()=>{if(!motion.matches)finish()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()})
 window.addEventListener('pageshow',event=>{
  if(!event.persisted)return
  away=false
  finish()
 })
 return {
  change(car,scrolling=false){
   // Each lane owns its own DOM image, even when both show the same selection.
   const next=car?.photo?{photo:car.photo,name:car.name,axles:car.axles}:original
   const approaching=scrolling&&motion.matches&&!visible()
   if(started&&next?.photo===requested?.photo&&!approaching)return
   const first=!started
   started=true
   requested=next
   const show=async()=>{
    if(next!==requested)return
    ready=next
    lane.dataset.ready=''
    if(first||approaching&&!running){
     if(current!==ready)park(ready)
     if(!current||!visible())return
     away=true
    }
    await advance()
   }
   if(!next){show();return}
   const img=next===original?initial:new Image()
   if(img!==initial){
    img.alt=next.name?next.name+', иллюстрация':''
    img.dataset.axles=next.axles||''
    img.addEventListener('load',()=>{if(img.naturalWidth<740)img.dataset.compact=''}, {once:true})
    img.src=next.photo
   }
   next.image=img
   if(!motion.matches||document.hidden||!node.animate){
    finish()
    lane.dataset.ready=''
    ready=next
    park(next)
    return
   }
   if(first&&lane.hasAttribute('data-car-picture')&&!scrolling&&next===original){
    lane.dataset.ready=''
    return
   }
   img.loading='eager'
   const waitForScroll=approaching&&'IntersectionObserver' in window?new Promise(resolve=>{
    const watcher=new IntersectionObserver(([entry])=>{if(entry.isIntersecting)done()})
    const timeout=setTimeout(done,700)
    function done(){clearTimeout(timeout);watcher.disconnect();resolve()}
    watcher.observe(lane)
   }):null
   Promise.all([img.decode(),waitForScroll]).then(show,()=>{
    if(next!==requested)return
    lane.dataset.ready=''
    // Do not display another vehicle beside the requested model on load failure.
    requested=ready=null
    advance()
   })
  }
 }
}
const heroLane=vehicleLane($('.brand-stage'))
const repairLane=vehicleLane($('[data-car-picture]'))
const serviceLane=vehicleLane($('[data-service-car]'))
const modelLinks=$$('[data-auto]')
const withCar=(path,slug)=>{
 const url=new URL(path,location.origin)
 if(slug)url.searchParams.set('auto',slug)
 else url.searchParams.delete('auto')
 return url.pathname+url.search+url.hash
}
const originalTopics=new Map($$('[data-book]').map(button=>[button,button.dataset.book]))
const carLinks=$$('a[href^="/yar/uslugi/"]')
const modelAdvice=$$('[data-advice]')
function setCar(car,scrolling=false){
 chosen=car
 serviceLane?.change(car)
 for(const [button,topic] of originalTopics){
   if(topic==='Расчёт стоимости работ')continue
   button.dataset.book=car?[topic===picker?.dataset.brand?'':topic,car.name].filter(Boolean).join(' · '):topic
 }
 for(const a of carLinks)a.href=withCar(a.href,car?.slug)
 if(!picker)return
 const active=modelAdvice.find(note=>note.dataset.advice===car?.slug)||modelAdvice[0]
 for(const note of modelAdvice){
   note.inert=note!==active
   note.setAttribute('aria-hidden',String(note!==active))
 }
 for(const a of modelLinks)a.setAttribute('aria-current',String(a.dataset.auto===car?.slug))
 setText($('[data-selected-title]'),'Услуги для '+(car?.name||picker.dataset.brand))
 setText($('[data-change-model]'),car?'Сменить модель':'Выбрать модель')
 heroLane?.change(car)
 repairLane?.change(car,scrolling)
}
function select(link,push=false){
 if(push)history.pushState(null,'',link?.href||location.pathname+'#models')
 setCar(link?{slug:link.dataset.auto,name:link.dataset.name,axles:link.dataset.axles,photo:$('img',link.closest('.model'))?.getAttribute('src')}:null,!!link&&push)
 if(push){
  const target=link?$('#repair'):picker
  $('h2',target).focus({preventScroll:true})
  target.scrollIntoView({block:'start',behavior:motion.matches&&link?'smooth':'instant'})
 }
}
function updateServiceVehicle(make,model){
 const url=new URL(location.href)
 if(make&&!model)url.searchParams.set('make',make)
 else url.searchParams.delete('make')
 if(model)url.searchParams.set('auto',model.slug)
 else url.searchParams.delete('auto')
 history.replaceState(null,'',url.pathname+url.search+url.hash)
 setCar(model)
 const back=$('[data-selected-car]')
 back.hidden=!model
 if(model){
   back.href=model.url
   setText(back,'К услугам модели')
 }else if(make){
   const label=makeSelect.selectedOptions[0].text
   for(const [button,topic] of originalTopics)button.dataset.book=[topic,label].filter(Boolean).join(' · ')
 }
}
async function loadModels(make,slug){
 const badge=$('[data-picked-emblem]')
 const mark=make&&emblem(make)
 badge.replaceChildren(...(mark?[mark]:[]))
 modelSelect.replaceChildren(new Option('Модель',''))
 modelSelect.disabled=true
 if(!make)return
 try{
  const data=await getIndex()
  if(makeSelect.value!==make)return
  for(const entry of data.filter(i=>i.kind==='Модель'&&i.url.startsWith('/yar/marki/'+make+'/'))){
   const code=new URL(entry.url,location.origin).searchParams.get('auto')
   const name=entry.name.slice(makeSelect.selectedOptions[0].text.length).trim()
   modelSelect.add(new Option(name||entry.name,code,false,slug===code))
  }
  modelSelect.disabled=modelSelect.options.length<2
  if(!slug)reveal(modelSelect,0,0)
 }catch{modelSelect.options[0].text='Модели недоступны'}
}
if(makeSelect){
 makeSelect.addEventListener('change',()=>{
   updateServiceVehicle(makeSelect.value,null)
   loadModels(makeSelect.value)
 })
 modelSelect.addEventListener('change',()=>{
   const code=modelSelect.value
   const model=code&&items?.find(i=>i.kind==='Модель'&&new URL(i.url,location.origin).searchParams.get('auto')===code)
   updateServiceVehicle(makeSelect.value,model?{...model,slug:code}:null)
 })
}
function applyURL(){
 const fixed=$('[data-current-model]')
 if(fixed){
  heroLane?.change(null)
  chosen={slug:fixed.dataset.currentModel,name:fixed.dataset.modelName}
  for(const a of carLinks)a.href=withCar(a.href,chosen.slug)
  return
 }
 const slug=new URL(location.href).searchParams.get('auto')
 const requestedMake=new URL(location.href).searchParams.get('make')
 if(!slug&&requestedMake&&makeSelect){
  makeSelect.value=requestedMake
  updateServiceVehicle(makeSelect.value,null)
  loadModels(makeSelect.value)
  return
 }
 if(picker)select(modelLinks.find(link=>link.dataset.auto===slug))
 else if(slug&&$('[data-selected-car]')){
  getIndex().then(data=>{
   const model=data.find(i=>i.kind==='Модель'&&new URL(i.url,location.origin).searchParams.get('auto')===slug)
   if(!model||new URL(location.href).searchParams.get('auto')!==slug)return
   if(makeSelect){
    const make=model.url.split('/')[3]
    makeSelect.value=make
    if(!makeSelect.value){updateServiceVehicle('',null);return}
    loadModels(make,slug)
   }
   setCar({slug,name:model.name,photo:model.photo,axles:model.axles})
   const a=$('[data-selected-car]')
   if(a){
    a.hidden=false
    a.href=model.url
    setText(a,makeSelect?'К услугам модели':'Услуги для '+model.name)
   }
  }).catch(()=>{})
 }
}
on('[data-auto]','click',event=>{
 if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
 event.preventDefault()
 select(event.currentTarget,true)
})
on('[data-change-model]','click',event=>{
 if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
 event.preventDefault()
 const old=$('[data-auto][aria-current=true]')
 select(null,true)
 old?.focus({preventScroll:true})
})
window.addEventListener('popstate',applyURL)
applyURL()
const map=$('[data-map]')
const reviews=$('[data-reviews]'),reviewDialog=$('#review-feed')
function reviewCarousel(root){
 const track=$('.review-track',root)
 const pages=$$('.review-pair',track)
 if(pages.length<2)return
 const interval=12000
 let current=0,timer,visible=false
 const canPlay=()=>motion.matches&&visible&&!document.hidden&&!$('dialog[open],.nav-toggle[aria-expanded=true]')
 function schedule(){
  clearTimeout(timer)
  if(canPlay())timer=setTimeout(advance,interval)
 }
 function advance(){
  if(!canPlay())return
  const from=pages[current]
  current=(current+1)%pages.length
  const to=pages[current]
  from.inert=true
  from.setAttribute('aria-hidden','true')
  to.inert=false
  to.setAttribute('aria-hidden','false')
  if(track.animate){
   // Move both cards as one layer. Keep the outgoing layer painted only during the slide.
   const frame=x=>({visibility:'visible',transform:'translate3d('+x*104+'%,0,0)',opacity:x===0?1:.38})
   const timing={duration:640,easing:'cubic-bezier(.58,0,.24,1)'}
   from.animate([frame(0),frame(-1)],timing)
   to.animate([frame(1),frame(0)],timing)
  }
  schedule()
 }
 motion.addEventListener('change',()=>{
  if(!motion.matches)track.getAnimations?.({subtree:true}).forEach(a=>a.finish())
  schedule()
 })
 document.addEventListener('visibilitychange',schedule)
 window.addEventListener('pagehide',()=>clearTimeout(timer))
 window.addEventListener('pageshow',schedule)
 const overlays=new MutationObserver(schedule)
 for(const element of $$('dialog,.nav-toggle'))overlays.observe(element,{attributes:true,attributeFilter:['open','aria-expanded']})
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting&&entry.intersectionRatio>=.4
   schedule()
  },{threshold:[0,.4]})
  observer.observe(track)
 }else visible=true
 schedule()
}
if(reviews)reviewCarousel($('#reviews'))
function syncReviews(allowed){
 if(!reviews)return
 const note=$('[data-review-preview]')
 note.hidden=allowed
 if(allowed)$('[data-load-reviews]').removeAttribute('aria-describedby')
 else $('[data-load-reviews]').setAttribute('aria-describedby',note.id)
}
// The local quotes stay in the page. Only the full feed needs a connection to Yandex.
on('[data-load-reviews]','click',()=>{
 openModal('review-feed')
 if($('iframe',reviews))return
 const frame=document.createElement('iframe')
 frame.title='Отзывы о сервисе на Яндекс Картах'
 frame.referrerPolicy='no-referrer'
 frame.src=reviews.dataset.reviews
 reviews.append(frame)
})
reviewDialog?.addEventListener('close',()=>{if(!reviewDialog.open)$('iframe',reviews)?.remove()})
window.addEventListener('pagehide',()=>{reviewDialog?.close();if(reviews)$('iframe',reviews)?.remove()})
const cookieName='yt_map_v2'
const notice=$('.cookie-notice')
let dismissed=false
notice.querySelector('.cookie-dismiss').addEventListener('click',()=>{dismissed=true;notice.hidden=true})
function readMapChoice(){
 try{
  const value=document.cookie.split('; ').find(x=>x.startsWith(cookieName+'='))?.split('=')[1]
  return value==='on'||value==='off'?value:null
 }catch{return null}
}
let choice=readMapChoice()
let transient=false
let mapVisible=!('IntersectionObserver' in window)
function updateSettings(){
 const selected=choice==='on'?'Включены Яндекс Карты.':choice==='off'?'Включена локальная карта.':'Выбор не сохранён. Сейчас используется локальная карта.'
 setText($('.consent-state'),selected+(transient?' Браузер не сохранил выбор. Настройка действует до перезагрузки.':''))
 $('.forget').hidden=!choice
}
function syncMap(){
 notice.hidden=!!choice||dismissed||!!$('main .legal')
 syncReviews(choice==='on')
 if(!map)return
 const show=choice==='on'
 setText($('[data-map-info]'),show?'Виджет Яндекса может использовать cookie и показывать рекламу.':'Включена локальная карта без запросов к Яндексу.')
 $('.local-map',map).hidden=show
 if(!show){$('iframe',map)?.remove();return}
 if(!mapVisible||$('iframe',map))return
 const frame=document.createElement('iframe')
 frame.title=map.dataset.title
 frame.loading='lazy'
 frame.referrerPolicy=map.dataset.map.includes('jsApiKey=')?'origin':'no-referrer'
 frame.src=map.dataset.map
 map.append(frame)
}
on('[data-consent],[data-cookie-choice]','click',event=>{
 const value=event.currentTarget.dataset.consent||event.currentTarget.dataset.cookieChoice
 dismissed=value==='clear'
 choice=value==='clear'?null:value
 try{document.cookie=cookieName+'='+(choice||'')+'; Path=/yar/; Max-Age='+(choice?15552000:0)+'; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'')}catch{}
 transient=!!choice&&readMapChoice()!==choice
 syncMap()
 const dialog=$('#privacy')
 const fromMap=dialog.open
 if(dialog.open)dialog.close()
 if(fromMap&&map&&map.getBoundingClientRect().top<innerHeight&&map.getBoundingClientRect().bottom>0){
  const target=choice==='on'?$('iframe',map):$('.map-pin',map)
  target?.focus({preventScroll:true})
 }
})
if(map&&!mapVisible){
 const viewport=new IntersectionObserver(([entry])=>{
  mapVisible=entry.isIntersecting
  if(mapVisible)syncMap()
 })
 viewport.observe(map)
}
window.addEventListener('pageshow',()=>{if(!transient)choice=readMapChoice();syncMap()})
window.addEventListener('focus',()=>{
 const saved=readMapChoice()
 if(!transient&&saved!==choice){reviewDialog?.close();choice=saved;syncMap();updateSettings()}
})
syncMap()
