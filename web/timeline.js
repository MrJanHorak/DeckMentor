// Bound the master peak envelope even for long recordings. Gaps in animation
// sampling are left blank. Never decode a whole set into a second audio buffer.
function peakEnvelope(limit=8192){
 const peaks=[];
 let interval=.025;
 function sample(time,peak){
  if(!Number.isFinite(time)||time<0)return;
  while(time>=interval*limit){
   for(let i=0;i<peaks.length;i+=2)peaks[i/2]=Math.max(peaks[i]||0,peaks[i+1]||0);
   peaks.length=Math.ceil(peaks.length/2);
   interval*=2;
  }
  const index=Math.floor(time/interval);
  peaks[index]=Math.max(peaks[index]||0,peak);
 }
 function columns(duration,width){
  const output=new Float32Array(width);
  peaks.forEach((peak,i)=>{
   const x=Math.floor(i*interval*width/duration);
   if(x<width)output[x]=Math.max(output[x],peak);
  });
  return output;
 }
 return {sample,columns};
}
if(typeof module!=='undefined')module.exports=peakEnvelope;

function setupTimeline(player){
 const panel=document.querySelector('#mixMap'), canvas=panel.querySelector('canvas');
 const cursor=panel.querySelector('input'), time=panel.querySelector('output');
 const markers=panel.querySelector('.markers');
 let envelope,blends=[],duration=0;
 const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 function reset(){
  envelope=peakEnvelope();
  blends=[];
  duration=0;
  panel.hidden=true;
  markers.replaceChildren();
 }
 function position(){
  if(!duration)return;
  cursor.value=player.currentTime;
  time.textContent=stamp(player.currentTime)+' / '+stamp(duration);
  panel.style.setProperty('--cursor',Math.min(100,player.currentTime*100/duration)+'%');
  blends.forEach(({start,end,button})=>{
   if(button)button.classList.toggle('activeBlend',player.currentTime>=start && player.currentTime<end);
  });
 }
 function finish(length){
  duration=Math.max(.01,length);
  cursor.max=duration;
  const pen=canvas.getContext('2d'), w=canvas.width,h=canvas.height;
  pen.clearRect(0,0,w,h);
  const columns=envelope.columns(duration,w/3);
  pen.fillStyle='#7186a2';
  columns.forEach((v,i)=>{
   const height=h*Math.min(1,v*1.6);
   pen.fillRect(i*3,(h-height)/2,2,height);
  });
  blends.forEach((entry,i)=>{
   const x=entry.start*w/duration;
   const width=Math.max(3,(entry.end-entry.start)*w/duration);
   pen.fillStyle='#49e2c453';pen.fillRect(x,0,width,h);
   pen.fillStyle='#49e2c4';pen.fillRect(x,0,3,h);
   const button=document.createElement('button');
   button.textContent='Blend '+(i+1)+' · '+stamp(entry.start);
   button.title=entry.names;
   button.onclick=()=>{
    if(replayMoment(entry.start)){
     const list=entry.card.parentElement;
     list.scrollTop=entry.card.getBoundingClientRect().top-list.getBoundingClientRect().top+list.scrollTop;
    }
   };
   entry.button=button;
   markers.append(button);
  });
  position();
 }
 canvas.onclick=e=>replayMoment(duration*e.offsetX/canvas.clientWidth,0);
 cursor.onchange=()=>{if(!replayMoment(+cursor.value,0))position()};
 player.addEventListener('timeupdate',position);
 player.addEventListener('seeked',position);
 return {
  reset,finish,
  sample:(at,peak)=>envelope.sample(at,peak),
  add:(result,card)=>blends.push({start:result.start,end:result.last,card,names:result.a.name+' + '+result.b.name}),
  show:visible=>{panel.hidden=!visible||!duration}
 };
}
