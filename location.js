// Local map of Polushkina Roshcha. Distances are in metres from the garage.
;(()=>{
 const panel=document.querySelector('.local-map')
 if(!panel)return
 const surface=panel.querySelector('canvas'),ctx=surface.getContext('2d')
 const pin=panel.querySelector('.map-pin'),anchor=pin.parentElement,info=panel.querySelector('#garage-address')
 const controls=[...panel.querySelectorAll('[data-zoom]')]
 const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
 let w=0,h=0,scale=1,zoom=0,x=0,y=0,dirty=false,paths
 function requestDraw(){
  if(!dirty){dirty=true;requestAnimationFrame(draw)}
 }
 function prepare(map){
  paths={labels:map.labels,garage:toPath([map.garage])}
  for(const key of ['green','lots','river','blocks','rail','minor','normal','main'])paths[key]=toPath(map[key])
  requestDraw()
 }
 function toPath(shapes){
  const path=new Path2D()
  for(const points of shapes){
   path.moveTo(points[0],points[1])
   for(let i=2;i<points.length;i+=2)path.lineTo(points[i],points[i+1])
  }
  return path
 }
 function draw(){
  dirty=false
  if(!w||!h||!paths)return
  const ratio=surface.width/w
  scale=Math.max(.56,Math.min(1.34,w/820))*Math.pow(1.55,zoom)
  const limitX=Math.max(0,1120-w/(2*scale)),limitY=Math.max(0,1120-h/(2*scale))
  x=clamp(x,-limitX,limitX);y=clamp(y,-limitY,limitY)
  const cx=w/2-x*scale,cy=h/2-y*scale
  anchor.style.left=(cx/w*100)+'%';anchor.style.top=(cy/h*100)+'%'
  anchor.hidden=cx < 0||cy < 0||cx>w||cy>h
  ctx.setTransform(ratio,0,0,ratio,0,0)
  ctx.fillStyle='#252a31';ctx.fillRect(0,0,w,h)
  ctx.save()
  ctx.translate(cx,cy);ctx.scale(scale,scale)
  ctx.lineJoin='round';ctx.lineCap='round'
  function fill(key,color){
   ctx.fillStyle=color;ctx.fill(paths[key])
  }
  function line(key,color,width){
   ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(paths[key])
  }
  fill('lots','#333840');fill('green','#28423e');fill('river','#25465e')
  line('rail','#15181d',3);ctx.setLineDash([6,6]);line('rail','#555a62',1.8);ctx.setLineDash([])
  line('minor','#464d57',Math.max(3,2/scale))
  line('normal','#626a75',8)
  line('main','#171b20',18);line('main','#84735c',16);line('main','#d2b37f',13)
  fill('blocks','#3f4650');line('blocks','#535963',.8)
  fill('garage','#884e2c');line('garage','#ff8b38',1.8)
  ctx.restore()
  function label(mx,my,text,angle,size,color,bold=false,outline='#252a31'){
   const ax=cx+mx*scale,ay=cy+my*scale
   if(ax < -100||ax>w+100||ay < -10||ay > h+10)return
   ctx.save();ctx.translate(ax,ay);ctx.rotate(angle)
   ctx.font=(bold?'750 ':'600 ')+size+'px Manrope, sans-serif'
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.lineJoin='round';ctx.lineWidth=3
   ctx.strokeStyle=outline;ctx.fillStyle=color
   ctx.strokeText(text,0,0);ctx.fillText(text,0,0)
   ctx.restore()
  }
  if(scale>.76){
   for(const [a,b,n] of paths.labels){
    if(n.includes('лит')&&scale<2.1||scale<1.6&&Math.abs(a)<63&&b<45&&b>-98)continue
    label(a,b,n,0,scale>1.9?12:10,'#bfc4cb')
   }
  }
  const roadSize=clamp(scale*12,12,16)
  label(-66,60,'ул. Полушкина Роща',.455,roadSize,'#24201b',true,'#d2b37f')
  if(scale> .72)label(-221,-26,'Лакокраска',0,12,'#e1e4e9')
  if(scale<=.72)label(-217,-26,'Лакокраска',0,11,'#e1e4e9')
  if(scale>1.3)label(56,60,'Проходная № 1',0,11,'#c7cdd5')
  label(585,-72,'Волга',1.07,15,'#99c9e6',true,'#25465e')
  if(scale>1)label(590,357,'ул. Полушкина Роща',.84,roadSize,'#24201b',true,'#d2b37f')
  const metres=[10,20,50,100,200,500].find(m=>m*scale>=40)||500
  const len=metres*scale
  ctx.fillStyle='#fafafa';ctx.fillRect(16,h-13,len,2)
  ctx.font='600 11px Manrope, sans-serif'
  ctx.strokeStyle='#191b20';ctx.lineWidth=3;ctx.strokeText(metres+' м',16,h-18);ctx.fillText(metres+' м',16,h-18)
  controls[0].disabled=zoom>=4;controls[1].disabled=zoom<=-2
 }
 function resize(){
  w=panel.clientWidth;h=panel.clientHeight
  const ratio=Math.min(devicePixelRatio||1,2)
  surface.width=Math.round(w*ratio);surface.height=Math.round(h*ratio);requestDraw()
 }
 function close(){info.hidden=true;pin.setAttribute('aria-expanded','false')}
 function changeZoom(delta,sx=0,sy=0){
  close()
  if(delta===0){x=y=zoom=0}
  else{
   const next=clamp(zoom+delta,-2,4)
   const shift=(1-Math.pow(1.55,zoom-next))/scale
   x+=sx*shift;y+=sy*shift;zoom=next
  }
  requestDraw()
 }
 for(const button of controls)button.addEventListener('click',()=>changeZoom(+button.dataset.zoom))
 pin.addEventListener('click',()=>{
   if(!info.hidden)return close()
   x=y=0;requestDraw()
   pin.setAttribute('aria-expanded','true');info.hidden=false
 })
 panel.addEventListener('keydown',e=>{
  if(e.key==='Escape'){close();pin.focus({preventScroll:true});return}
  if(e.target!==surface)return
  if(['-','+','=','Home'].includes(e.key))changeZoom(e.key==='Home'?0:e.key==='-'?-1:1)
  else if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
   close()
   x+=((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*64/scale
   y+=((e.key==='ArrowDown')-(e.key==='ArrowUp'))*64/scale
   requestDraw()
  }else return
  e.preventDefault()
 })
 let dragging
 surface.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return
  close();surface.setPointerCapture(e.pointerId)
  dragging={x,y,px:e.clientX,py:e.clientY,id:e.pointerId}
 })
 surface.addEventListener('pointermove',e=>{
  if(!dragging||e.pointerId!==dragging.id)return
  x=dragging.x-(e.clientX-dragging.px)/scale
  y=dragging.y-(e.clientY-dragging.py)/scale
  requestDraw()
 })
 surface.addEventListener('lostpointercapture',()=>dragging=null)
 surface.addEventListener('dblclick',e=>changeZoom(1,e.offsetX-w/2,e.offsetY-h/2))
 surface.addEventListener('wheel',e=>{
  if(!e.ctrlKey&&!e.metaKey)return
  e.preventDefault();changeZoom(-Math.sign(e.deltaY)*.25,e.offsetX-w/2,e.offsetY-h/2)
 },{passive:false})
 const resizer=new ResizeObserver(resize)
 resizer.observe(panel)
 async function load(){
  try{
   const response=await fetch('/yar/location.json',{priority:'low'})
   if(!response.ok)throw Error('map')
   prepare(await response.json())
   document.fonts.ready.then(requestDraw)
  }catch{
   panel.querySelector('.map-zoom').hidden=true
   surface.hidden=true
   panel.querySelector('.map-credit').hidden=true
   pin.click()
  }
 }
 // The compact local dataset can load at low priority while the page is idle.
 if(!panel.hidden)load()
 else {
  const watch=new MutationObserver(()=>{
   if(!panel.hidden){watch.disconnect();load()}
  })
  watch.observe(panel,{attributes:true,attributeFilter:['hidden']})
 }
})()
