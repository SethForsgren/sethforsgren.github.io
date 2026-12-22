'use strict';
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const screenBox=canvas.parentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)');
// Each full sequence has nine exposures. Connecting shots use a
// single row. Keep movement, sound and deep links on one timeline.
const timeline=[];
const offsets=reels.map((shot,reel)=>{
  const offset=timeline.length;
  shot.notes.forEach((_,frame)=>timeline.push({reel,frame}));
  return offset;
});
const total=timeline.length;
const plates=new Map(),loading=new Set(),missing=new Set();
// Optional entry points for previewing individual passages.
const start=new URLSearchParams(window.location.search).get('start');
const entry=new Map([['riffusion','riffusion'],['print','ink'],['pop','fanfare'],['lilies','garden'],['stars','silent'],['sky','stars'],['portraits','portraits'],['city','bridge'],['wave','mitosis'],['threads','threads'],['wood','chisels'],['winter','ornament'],['petals','flower'],['bakery','bake']]).get(start);
const firstReel=Math.max(0,reels.findIndex(shot=>shot.id===entry));
const openingFrame=firstReel?offsets[firstReel]:4;
if(firstReel)screenBox.style.background='transparent';
let position=openingFrame,pointer=null,prev=null,raf=0,stamp=0,carry=0,lastCut=-Infinity;
let aimX=.5,aimY=.5,x=.5,y=.5,velocity=0,showing=false;
const chapter=()=>timeline[position].reel;
const within=()=>timeline[position].frame;

// Keep a few seconds of film decoded, even on a fast swipe. On mobile
// the full set of decoded sheets would otherwise take over 260 MiB.
function warm(){
  const start=chapter(),lookahead=4;
  const wanted=new Set();
  for(let n=0;n<=lookahead;n++){
    const id=(start+n)%reels.length;
    wanted.add(id);
    if(!plates.has(id)&&!loading.has(id)&&!missing.has(id))loadPlate(id);
  }
  for(const id of plates.keys())if(!wanted.has(id))plates.delete(id);
}
async function loadPlate(i){
  loading.add(i);
  const image=new Image();
  image.decoding='async';
  if(i===chapter())image.fetchPriority='high';
  image.src='film/'+reels[i].id+'.webp';
  try{
    await image.decode();
    if(image.naturalWidth!==1254||image.naturalHeight!==418*reels[i].rows)throw new Error('Unexpected sheet');
    plates.set(i,image);
  }catch{missing.add(i)}
  loading.delete(i);
  if(!showing){
    if(missing.size===reels.length)return;
    let index=firstReel;
    while(missing.has(index))index=(index+1)%reels.length;
    if(plates.has(index)){
      showing=true;position=index===firstReel?openingFrame:offsets[index];describe();draw();warm();
    }else if(index<reels.length&&!loading.has(index))loadPlate(index);
  }
}
function describe(){
  const shot=reels[chapter()];
  canvas.style.filter=shot.grade;
  canvas.setAttribute('aria-label',shot.label);
}
function fit(){
  const size=clamp(Math.round(screenBox.getBoundingClientRect().width*devicePixelRatio),320,1080);
  if(size!==canvas.width){canvas.width=canvas.height=size;draw()}
  document.documentElement.classList.toggle('fits',document.body.scrollHeight<=innerHeight+1);
}
// A photo is a hard cut. Small changes in framing between cuts follow
// the hand, without tweening or blending the subjects themselves.
function crop(reel,index,u,v,part){
  const f=index+reel.firstTile,progress=clamp((index+part)/reel.notes.length);
  const drift=reduce.matches?0:(reel.push||0)*(progress*progress*(3-2*progress));
  const side=418*(reel.scale-drift);
  // Some subjects sit on black. Let the dark field continue
  // around them instead of clipping the filaments as they expand.
  if(side>418){
    const margin=(side-414)/2;
    return [418*(f%3)+2,418*Math.floor(f/3)+2,414,414,
      (margin+(u-.5)*margin*.76)/side,(margin+(v-.5)*margin*.76)/side,414/side];
  }
  const [cx,cy]=reel.xy[f];
  const travel=(418-side-12)*.96;
  const left=clamp(cx-side/2-(u-.5)*travel,6,418-side-6);
  const top=clamp(cy-side/2-(v-.5)*travel,6,418-side-6);
  return [418*(f%3)+left,418*Math.floor(f/3)+top,side,side];
}
function draw(){
  const i=chapter(),im=plates.get(i);
  if(!im)return;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  const shot=reels[i],frame=within();
  // The first collage still follows the print. From the woodcut through
  // the foam, reflect the water and compensate for the pointer's pan.
  const mirror=shot.id==='swell'||(shot.id==='breaker'&&frame>=1);
  const [sx,sy,w,h,dx=0,dy=0,k=1]=crop(shot,frame,mirror?1-x:x,y,clamp(carry));
  const size=canvas.width;
  if(k<1){
    ctx.fillStyle='#000';
    ctx.fillRect(0,0,size,size);
  }
  if(mirror){
    ctx.save();
    ctx.setTransform(-1,0,0,1,size,0);
  }
  ctx.drawImage(im,sx,sy,w,h,dx*size,dy*size,k*size,k*size);
  if(mirror)ctx.restore();
}
function advance(){
  if(!showing)return false;
  let next=(position+1)%total;
  while(missing.has(timeline[next].reel)){
    next=offsets[(timeline[next].reel+1)%reels.length];
  }
  const n=timeline[next].reel;
  if(!plates.has(n)){
    if(!loading.has(n))loadPlate(n);
    return false;
  }
  position=next;
  if(within()===0){describe();warm()}
  if(pointer!==null)playFrame(n,within(),aimX,velocity,false);
  return true;
}
function animate(now){
  raf=0;
  const dt=clamp(now-stamp,1,68);
  stamp=now;
  const ease=1-Math.exp(-dt/74);
  x+=(aimX-x)*ease;y+=(aimY-y)*ease;
  const done=Math.abs(aimX-x)+Math.abs(aimY-y)<.001;
  if(done){x=aimX;y=aimY}
  draw();
  if(!done)raf=requestAnimationFrame(animate);
}
function requestDraw(){
  if(!raf){stamp=performance.now()-16;raf=requestAnimationFrame(animate)}
}
function locate(e){return {x:e.clientX,y:e.clientY,t:e.timeStamp}}
function focusOn(p){
  if(reduce.matches)return;
  aimX=clamp(p.x/innerWidth);aimY=clamp(p.y/innerHeight);
  requestDraw();
}
function move(e){
  if(!e.isPrimary||(pointer!==null&&pointer!==e.pointerId))return;
  if(pointer===null&&(e.pointerType!=='mouse'||reduce.matches))return;
  const p=locate(e);
  focusOn(p);
  if(prev){
    // Always integrate unsigned path length. No inertia, no auto-play,
    // and no jump when the pointer returns from outside the window.
    const distance=Math.hypot(p.x-prev.x,p.y-prev.y);
    if(!distance)return;
    const dt=Math.max(1,p.t-prev.t);
    const frame=within();
    const reel=reels[chapter()];
    // Let the opening pose register. Hold a completed object a beat
    // longer than the tiny intermediate steps that made it.
    // Pause on the finished painting, gather speed through the
    // surface, then drift. Distance still comes solely from the hand.
    const weight=reel.rhythm?.[frame]??(frame===reel.notes.length-1?1.51:frame===0?1.17:frame===4?1.02:.88);
    const spacing=clamp(innerWidth*.032,13,54)*reel.pace*weight;
    const response=1-Math.exp(-dt/46);
    velocity+=(clamp(distance/dt*850/innerWidth)-velocity)*response;
    carry=Math.min(1.42,carry+distance/spacing);
    const minHold=reduce.matches?355:reel.rhythm?clamp(63*weight,42,185):frame===reel.notes.length-1?82:45;
    if(carry>=1&&p.t-lastCut>=minHold&&advance()){
      carry-=1;lastCut=p.t;
      if(reduce.matches)draw();
    }
  }
  prev=p;
}
window.addEventListener('pointermove',move,{passive:true});
document.documentElement.addEventListener('pointerenter',e=>{
  if(e.pointerType==='mouse'&&pointer===null)prev=locate(e);
});
document.documentElement.addEventListener('pointerleave',()=>{if(pointer===null)prev=null});
window.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||pointer!==null||e.target.closest('a'))return;
  pointer=e.pointerId;prev=locate(e);focusOn(prev);
  if(e.target.setPointerCapture)e.target.setPointerCapture(pointer);
  velocity=0;begin();
  playFrame(chapter(),within(),prev.x/innerWidth,.28,true);
});
for(const type of ['pointerup','lostpointercapture','pointercancel']){
  window.addEventListener(type,e=>{
    if(pointer!==e.pointerId)return;
    pointer=null;
    prev=e.pointerType==='mouse'&&type==='pointerup'?locate(e):null;
    if(type==='pointerup')answer();else motif=[];
    rest();
  });
}
screenBox.addEventListener('keydown',e=>{
  if(!['Enter',' ','ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)||pointer!==null)return;
  e.preventDefault();if(e.repeat)return;
  carry=0;advance();draw();begin();
  playFrame(chapter(),within(),.5,.28,true);answer();rest();
});
function clear(){
  prev=pointer=null;motif=[];stopAnswer();
  if(audio)audio.suspend().catch(()=>{});
}
window.addEventListener('blur',clear);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
window.addEventListener('resize',fit);
new ResizeObserver(fit).observe(screenBox);
fit();loadPlate(firstReel);
