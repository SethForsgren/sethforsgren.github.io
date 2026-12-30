'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const screenBox=canvas.parentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)');
// Each full sequence has nine exposures. Connecting shots use a
// single row. Keep movement and deep links on one timeline.
const timeline=[];
const offsets=reels.map((shot,reel)=>{
  const offset=timeline.length;
  for(let frame=0;frame<shot.count;frame++)timeline.push({reel,frame});
  return offset;
});
const total=timeline.length;
const plates=new Map(),loading=new Set(),missing=new Set();
// Optional entry points for previewing individual passages.
const start=new URLSearchParams(window.location.search).get('start');
const entry=new Map([['soccer','volley'],['football','volley'],['glass','prism'],['sauna','loyly'],['snow','skier'],['sketches','sketches'],['ride','cyclists'],['riffusion','riffusion'],['print','ink'],['pop','fanfare'],['lilies','garden'],['stars','silent'],['sky','stars'],['portraits','portraits'],['city','bridge'],['wave','mitosis'],['threads','threads'],['wood','chisels'],['winter','ornament'],['petals','flower'],['bakery','bake']]).get(start);
const firstReel=Math.max(0,reels.findIndex(shot=>shot.id===entry));
const openingFrame=firstReel?offsets[firstReel]:4;
if(firstReel)screenBox.style.background='transparent';
let position=openingFrame,pointer=null,prev=null,raf=0,stamp=0,carry=0,lastCut=-Infinity;
let aimX=.5,aimY=.5,x=.5,y=.5,showing=false;
const chapter=()=>timeline[position].reel;
const within=()=>timeline[position].frame;

// All crops use the original 418px coordinate system. Each sheet is
// decoded at one resolution and stays there until it leaves the buffer.
const qualities=[
  {dir:'film/compact/',tile:256},
  {dir:'film/standard/',tile:352},
  {dir:'film/',tile:418}
];
const reducedData=matchMedia('(prefers-reduced-data: reduce)');
const connection=navigator.connection;
function ceiling(){
  if(reducedData.matches||connection?.saveData||
     ['slow-2g','2g','3g'].includes(connection?.effectiveType))return 0;
  const speed=connection?.downlink;
  if(speed>0&&speed<2.5)return 0;
  if(speed>0&&speed<8)return 1;
  return 2;
}
// Without a connection estimate, start at medium quality and learn
// from actual same-origin transfers. Ignore cache hits and tiny files.
function initialQuality(){
  return Math.min(ceiling(),connection?.downlink>=8?2:1);
}
let quality=initialQuality(),quick=0,engaged=false;
function measure(image,level,elapsed){
  if(level!==quality)return;
  const samples=performance.getEntriesByName?.(image.src,'resource');
  const timing=samples?.[samples.length-1];
  if(!timing){
    if(elapsed>950){quality=0;quick=0}
    return;
  }
  if(!timing.transferSize||timing.encodedBodySize<8192||!timing.duration)return;
  const speed=timing.encodedBodySize*.008/timing.duration; // Mbps, including latency
  if(speed<1.6||timing.duration>1250){
    quality=0;quick=0;
  }else if(level===2&&(speed<5||timing.duration>780)){
    quality=1;quick=0;
  }else if(level<ceiling()&&speed>(level===0?2.6:8)){
    // Require consecutive good samples to avoid oscillation on weak links.
    if(++quick>=2){quality++;quick=0}
  }else quick=0;
}
function resetEstimate(){quality=initialQuality();quick=0}
connection?.addEventListener?.('change',resetEstimate);
reducedData.addEventListener?.('change',resetEstimate);

// Keep the idle page small. Once moving, queue in playback order so
// distant frames cannot take all the bandwidth from the next cut.
function warm(){
  if(!showing)return;
  const start=chapter(),ahead=engaged?4:(quality===2?0:1);
  const wanted=new Set();
  for(let n=0;n<=ahead;n++){
    const id=(start+n)%reels.length;
    wanted.add(id);
    if(loading.size<2&&!plates.has(id)&&!loading.has(id)&&!missing.has(id))loadPlate(id);
  }
  for(const id of plates.keys())if(!wanted.has(id))plates.delete(id);
}
function engage(){
  if(!engaged){engaged=true;warm()}
}
async function loadPlate(i){
  loading.add(i);
  const level=Math.min(quality,ceiling());
  // A damaged or unavailable variant should not strand the sequence.
  for(const candidate of new Set([level,0,1,2])){
    const {dir,tile}=qualities[candidate];
    const image=new Image();
    image.decoding='async';
    if(!showing||i===(chapter()+1)%reels.length)image.fetchPriority='high';
    const then=performance.now();
    image.src=dir+reels[i].id+'.webp';
    try{await image.decode()}catch{
      if(navigator.onLine===false)break;
      continue;
    }
    if(image.naturalWidth!==tile*3||image.naturalHeight!==tile*reels[i].rows)continue;
    plates.set(i,image);
    measure(image,candidate,performance.now()-then);
    break;
  }
  loading.delete(i);
  if(!plates.has(i)&&navigator.onLine===false)return;
  if(!plates.has(i))missing.add(i);
  if(!showing){
    if(missing.size===reels.length)return;
    if(!plates.has(i)){loadPlate((i+1)%reels.length);return}
    showing=true;
    position=i===firstReel?openingFrame:offsets[i];
    describe();draw();
  }
  warm();
}
window.addEventListener('online',()=>{
  missing.clear();
  resetEstimate();
  if(showing)warm();
  else if(!loading.size)loadPlate(firstReel);
});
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
  const f=index+reel.firstTile,progress=clamp((index+part)/reel.count);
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
  const ratio=im.naturalWidth/1254;
  ctx.drawImage(im,sx*ratio,sy*ratio,w*ratio,h*ratio,dx*size,dy*size,k*size,k*size);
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
    engage();
    const frame=within();
    const reel=reels[chapter()];
    // Let the opening pose register. Hold a completed object a beat
    // longer than the tiny intermediate steps that made it.
    // Pause on the finished painting, gather speed through the
    // surface, then drift. Distance still comes solely from the hand.
    const weight=reel.rhythm?.[frame]??(frame===reel.count-1?1.51:frame===0?1.17:frame===4?1.02:.88);
    const spacing=clamp(innerWidth*.032,13,54)*reel.pace*weight;
    carry=Math.min(1.42,carry+distance/spacing);
    const minHold=reduce.matches?355:reel.rhythm?clamp(63*weight,42,185):frame===reel.count-1?82:45;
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
  engage();
});
for(const type of ['pointerup','lostpointercapture','pointercancel']){
  window.addEventListener(type,e=>{
    if(pointer!==e.pointerId)return;
    pointer=null;
    prev=e.pointerType==='mouse'&&type==='pointerup'?locate(e):null;
  });
}
screenBox.addEventListener('keydown',e=>{
  if(!['Enter',' ','ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)||pointer!==null)return;
  e.preventDefault();if(e.repeat)return;
  engage();carry=0;advance();draw();
});
function clear(){
  prev=pointer=null;
}
window.addEventListener('blur',clear);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
window.addEventListener('resize',fit);
new ResizeObserver(fit).observe(screenBox);
fit();loadPlate(firstReel);
