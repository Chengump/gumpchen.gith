(()=>{
'use strict'
const root=document.querySelector('.campus')
if(!root) return
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const buttons=Array.from(root.querySelectorAll('.seal')), panels=Array.from(root.querySelectorAll('.school-page'))
const box=root.querySelector('.show-seals'), tau=Math.PI*2
let loading=false, visible=false, timer=0, last=0, dirty=true
const state=buttons.map((button,index)=>({
  button,index,slot:button.querySelector('.medal'),fallback:button.querySelector('.face'),
  active:index===0,mix:index===0?1:0,x:0,y:0,rot:0,pitch:0,hover:false,turn:0,anim:0,size:320
}))
function start(){
 if(!timer&&visible&&!document.hidden)timer=requestAnimationFrame(step)
}
function refresh(){
 dirty=true
 for(const s of state)s.size=Math.min(820,Math.max(180,Math.round(s.slot.clientWidth*Math.min(2.5,Math.max(devicePixelRatio,1.72)))))
 start()
}
window.ensure3D=()=>window.siyu3DReady||(window.siyu3DReady=new Promise((resolve,reject)=>{
 const tag=document.createElement('script')
 tag.src='Siyu-Media/seals.js';tag.onload=resolve;tag.onerror=reject
 document.head.append(tag)
}))
function load(){
 if(loading)return
 loading=true
 window.ensure3D().then(()=>{
   for (const s of state) {
    try{s.draw=window.mountSeal(s.slot,!s.index)}catch(error){console.warn('Crest rendering is using the vector fallback.',error.message)}
   }
   refresh()
 }).catch(()=>{loading=false})
}
function step(t){
 timer=0
 if(!visible||document.hidden||document.querySelector("#studio[open]"))return
 const still=reduce.matches,dt=Math.min(50,t-last)
 if(!still&&dt<31&&!state.some(s=>s.pointer||s.hover||s.anim)){start();return}
 if(!dirty&&still)return
 last=t
 let settling=false
 for(const s of state){
  const {index:i,hover,active}=s
  const drag=s.pointer&&s.pointer.moved
  const speed=1-Math.exp(-dt/(drag?32:104))
  const phase=t*.0013+i*2.47
  const steady=still?0:Math.sin(phase)*.011
  const base=still?0:(i?1:-1)*((active?.108:.296)+Math.cos(phase)*.086)
  const yaw=drag?s.pointer.turn+((s.pointer.xDiff/s.slot.clientWidth)*tau*.78):hover&&!still?s.x*.56:base
  const tilt=drag?s.pointer.pitch:still?0:hover?-s.y*.38:Math.sin(.92*phase)*.057-.045
  s.rot+=Math.atan2(Math.sin(yaw-s.rot),Math.cos(yaw-s.rot))*(still?1:speed)
  s.pitch+=(tilt-s.pitch)*(still?1:speed)
  s.mix+=((active?1:0)-s.mix)*(still?1:1-Math.exp(-dt/172))
  let turn=0,glint=4,bounce=0
  if(s.anim&&!still){
    const progress=Math.min(1,(t-s.anim)/1290)
    // Show the reverse briefly at mid-turn.
    const h=progress<.5?progress*2:(progress-.5)*2
    turn=(progress<.5?0:Math.PI)+Math.PI*(h*h*(3-2*h))
    bounce=Math.sin(progress*Math.PI)
    glint=progress<.68?3:(progress-.68)*12-2
    if(progress>=1)s.anim=0
  }else if(!still){
   const k=((t+i*2600)%8800)/8800
   if(k<.21)glint=k*18-1.9
   if(s.hover&&s.enter)glint=Math.min(4,(t-s.enter)/225-2)
  }
  const rotation=s.rot+turn
  const scale=.84+.17*s.mix+(hover&&!still?.042:0)+bounce*.02
  const dy=.006+steady*3+.028*s.mix+bounce*.1
  if(s.draw)s.draw(s.pitch,rotation,scale,dy,glint,s.size)
  if(!s.slot.classList.contains('ready')){
    const flip=Math.cos(rotation)<0?Math.PI:0
    s.fallback.style.transform='translateY('+(-dy*50)+'%) rotateY('+(rotation+flip)+'rad) rotateX('+s.pitch+'rad) scale('+scale+')'
  }
  if(s.pointer)settling=true
 }
 dirty=settling
 if(!still||settling)start()
}
function select(s,spin){
 const isNew=root.dataset.selected!==s.button.dataset.school
 root.dataset.selected=s.button.dataset.school
 for(const t of state){
  t.active=t===s
  t.button.setAttribute('aria-pressed',t===s?'true':'false')
  const panel=panels[t.index]
  panel.hidden=t!==s
  panel.inert=t!==s
  if(t===s&&isNew&&!reduce.matches){
    Array.from(panel.querySelectorAll('.result,.plate-label,.thesis-art img')).forEach((el,id)=>{
      el.getAnimations().forEach(a=>a.cancel())
      el.animate(el.tagName==='IMG'?[{opacity:.3,transform:'scale(1.045)'},{opacity:1,transform:'scale(1)'}]:[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:el.tagName==="IMG"?750:410,delay:32*id,fill:'backwards',easing:'cubic-bezier(.16,.8,.25,1)'})
    })
  }
 }
 if(spin&&!reduce.matches)s.anim=performance.now()
 dirty=true;start()
}
for(const s of state){
 const b=s.button
 function hover(e){
  const r=s.slot.getBoundingClientRect()
  s.x=Math.max(-1,Math.min(1,2*(e.clientX-r.left)/r.width-1))
  s.y=Math.max(-1,Math.min(1,2*(e.clientY-r.top)/r.height-1))
 }
 b.addEventListener('pointerenter',e=>{s.hover=e.pointerType==='mouse';s.enter=performance.now();hover(e)})
 b.addEventListener('pointerleave',()=>{s.hover=false})
 b.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return
   s.suppress=false
   s.pointer={id:e.pointerId,x:e.clientX,y:e.clientY,turn:s.rot,pitch:s.pitch,moved:false,xDiff:0}
   b.setPointerCapture(e.pointerId)
 })
 b.addEventListener('pointermove',e=>{
   hover(e)
   const p=s.pointer
   if(!p||e.pointerId!==p.id)return
   const dx=e.clientX-p.x,dy=e.clientY-p.y
   if(!p.moved&&Math.abs(dx)<5)return
   if(!p.moved&&e.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx))return
   if(!p.moved){p.moved=true;s.anim=0;select(s,false)}
   p.xDiff=dx;p.pitch=Math.max(-.93,Math.min(.93,-dy/s.slot.clientHeight*2))
   dirty=true;start()
 })
 function finish(){if(!s.pointer)return;s.suppress=s.pointer.moved;s.pointer=null;dirty=true;start()}
 b.addEventListener('pointerup',finish)
 b.addEventListener('lostpointercapture',finish)
 b.addEventListener('pointercancel',finish)
 b.addEventListener('click',e=>{
   if(s.suppress&&e.detail!==0){s.suppress=false;return}
   select(s,true)
 })
 b.addEventListener('keydown',e=>{
   if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return
   e.preventDefault();e.stopPropagation()
   const next=state[e.key==='Home'?0:e.key==='End'?1:1-s.index]
   next.button.focus({preventScroll:true});select(next,true)
 })
}
root.classList.add('enhanced')
new ResizeObserver(refresh).observe(box)
reduce.addEventListener('change',refresh)
window.addEventListener('resize',refresh,{passive:true})
document.addEventListener('visibilitychange',refresh)
document.querySelector('#studio')?.addEventListener('close',refresh)
function viewport(inView){
 visible=inView
 if(visible){load();refresh()}
 else if(timer){cancelAnimationFrame(timer);timer=0}
}
new IntersectionObserver(([e])=>viewport(e.isIntersecting),{rootMargin:'120px'}).observe(box)
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-wechat]')
 if(!b)return
 const txt=b.querySelector('.coordinate'),hint=b.querySelector('.signal-copy')
 let copied=false
 try{await navigator.clipboard.writeText(txt.textContent);copied=true}catch{
   const range=document.createRange();range.selectNodeContents(txt)
   const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range)
   try{copied=document.execCommand('copy')}catch{}
   if(copied)sel.removeAllRanges()
 }
 hint.textContent=copied?'Copied ✓':'Select & copy'
 clearTimeout(b.restore);b.restore=setTimeout(()=>hint.textContent='Copy',2100)
})
})()
