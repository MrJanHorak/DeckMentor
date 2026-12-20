// Estimate a steady pulse using short energy changes and their repeating intervals.
// This function is also run in a dedicated browser worker, so keep it self-contained.
function estimateTempo(data, sampleRate){
 const hz=200, hop=sampleRate/hz;
 const frames=Math.floor(data.length/hop);
 if(frames<hz*8)return 0;
 const attacks=new Float32Array(frames);
 let prev=0,slow=0,max=0;
 for(let i=0;i<frames;i++){
  let energy=0;
  for(let j=Math.floor(i*hop);j<Math.floor((i+1)*hop);j++){
   const x=data[j];
   energy+=x*x;
  }
  const rms=Math.sqrt(energy/hop);
  attacks[i]=Math.max(0,rms-prev,0.35*(rms-slow));
  max=Math.max(max,attacks[i]);
  slow+=.22*(rms-slow);
  prev=rms;
 }
 if(max<.002)return 0;
 let power=0,peaks=0;
 for(let i=0;i<frames;i++){
  attacks[i]=Math.min(.4,Math.max(0,attacks[i]/max-.055));
  power+=attacks[i]**2;
  if(attacks[i]>.12 && !(attacks[i-1]>.12))peaks++;
 }
 if(peaks<6)return 0;
 // Fractional lags are interpolated to avoid rounding fast tempos to integer bins.
 const corr=new Float64Array(700);
 for(let lag=1;lag<corr.length;lag++){
  let sum=0;
  for(let i=lag;i<frames;i++)sum+=attacks[i]*attacks[i-lag];
  corr[lag]=sum/power;
 }
 function score(lag){
  const n=Math.floor(lag);
  return corr[n]+(lag-n)*(corr[n+1]-corr[n]);
 }
 let best=0, bpm=0;
 for(let tick=700;tick<=1900;tick++){
  const period=hz*600/tick;
  const strength=(score(period)+.5*score(2*period)+.4*score(3*period)+1.4*score(4*period)) * Math.pow(tick/1200,.22);
  if(strength>best){best=strength;bpm=tick/10}
 }
 return best>.47?bpm:0;
}
if(typeof module!=='undefined')module.exports=estimateTempo;

// Decode one local file at a time. Send a copy of at most 60 seconds to the worker.
// Never transfer a live deck's audio buffer or replace a user's tempo correction.
let analysisQueue=Promise.resolve();
function queueTempo(track){
 if(track.queued || (track.bpm && (track.key || track.manualKey)))return;
 track.queued=true;
 if(!track.bpm)track.analysis="Estimating…";
 analysisQueue=analysisQueue.then(async()=>{
  try{
   const buffer=await ctx.decodeAudioData(await track.file.arrayBuffer());
   const rate=buffer.sampleRate;
   const start=Math.max(0,Math.floor((buffer.length-rate*60)/2));
   const excerpt=buffer.getChannelData(0).slice(start,start+rate*60);
   const script=estimateTempo.toString()+'\n'+estimateKey.toString()+
    '\nonmessage=({data:{data,rate}})=>postMessage([estimateTempo(data,rate),estimateKey(data,rate)]);';
   const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
   let worker;
   try{
    worker=new Worker(url);
    const [bpm,key]=await new Promise((resolve,reject)=>{
     worker.onmessage=e=>resolve(e.data);
     worker.onerror=reject;
     worker.postMessage({data:excerpt,rate},[excerpt.buffer]);
    });
    if(!track.manualKey && !track.key){
     track.key=keyNames[key]||'';
     track.refreshKey?.();
    }
    if(!track.bpm && bpm){
     track.bpm=bpm;
     track.analysis='Estimated BPM';
     suggest();
    }else if(!track.bpm)track.analysis='Enter BPM';
    setPlanner.update(track);
   }finally{
    worker?.terminate();
    URL.revokeObjectURL(url);
   }
  }catch{
   if(!track.bpm)track.analysis='Enter BPM';
  }
  track.refreshTempo?.();
 });
}

function tempoControls(row,track){
 keyControl(row,track);
 const input=document.createElement('input');
 input.type='number';
 input.placeholder='BPM';
 input.min=40;
 input.max=250;
 input.step=.1;
 input.setAttribute('aria-label','BPM for '+track.name);
 const status=row.children[1];
 row.children[2].replaceChildren(input);
 const buttons=row.children[4];
 buttons.className='tempoOptions';
 const half=document.createElement('button'), twice=document.createElement('button');
 half.textContent='½';
 twice.textContent='2×';
 half.title='Halve BPM';
 twice.title='Double BPM';
 buttons.replaceChildren(half,twice);
 track.refreshTempo=()=>{
  if(document.activeElement!==input)input.value=track.bpm||'';
  status.textContent=track.analysis||'Saved BPM';
  half.disabled=track.bpm<80;
  twice.disabled=!track.bpm||track.bpm>125;
 };
 function change(value){
  if(!Number.isFinite(value)||value<40||value>250){
   input.value=track.bpm||'';
   return;
  }
  // Editing a library track must not disturb unrelated playing decks.
  if(decks.some(d=>d.track===track)){
   for(const deck of decks){
    deck.unsync();
    if(deck.track===track)deck.loopOff();
   }
  }
  track.bpm=Math.round(value*10)/10;
  if(track.anchor!=null && !saveGrid(track))say('Grid tempo changes apply to this tab only.');
  track.analysis='Manual BPM';
  input.value=track.bpm;
  track.refreshTempo();
  setPlanner.update(track);
  suggest();
 }
 input.onchange=()=>change(input.valueAsNumber);
 input.onblur=()=>{input.value=track.bpm||''};
 half.onclick=()=>change(track.bpm/2);
 twice.onclick=()=>change(track.bpm*2);
 queueTempo(track);
 track.refreshTempo();
}
