// Self-contained for the offline analysis worker. Return an index into keyNames
// (C through B, then Cm through Bm), or -1 when the evidence is ambiguous.
function estimateKey(samples,rate){
 if(samples.length<rate*8)return -1;
 const stride=Math.max(1,Math.floor(rate/6000)), hz=rate/stride;
 const size=Math.round(hz*.36);
 const chunk=new Float32Array(size);
 const window=chunk.map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/(size-1)));
 const chroma=new Float64Array(12);
 const coefficients=new Float64Array(48).map((_,i)=>2*Math.cos(2*Math.PI*440*2**((i+36-69)/12)/hz));
 // Probe four octaves with a Goertzel filter bank. Cap the contribution of
 // each frame so that a loud attack does not dominate the whole track.
 const frames=Math.min(150,Math.floor(samples.length/rate*3));
 for(let f=0;f<frames;f++){
  const offset=Math.floor(f*(samples.length-size*stride)/(frames-1));
  for(let i=0;i<size;i++){
   let sum=0;
   for(let j=0;j<stride;j++)sum+=samples[offset+i*stride+j];
   chunk[i]=sum/stride*window[i];
  }
  const bins=new Float64Array(12);
  const spectrum=new Float64Array(coefficients.length);
  for(let n=0;n<coefficients.length;n++){
   let prev=0,last=0;
   const c=coefficients[n];
   for(let j=0;j<size;j++){
    const next=chunk[j]+c*prev-last;
    last=prev;prev=next;
   }
   const amplitude=Math.sqrt(Math.max(0,prev*prev+last*last-c*prev*last))/size;
   spectrum[n]=amplitude;
  }
  // Reject broad transients such as kick drums and snares.
  for(let n=1;n<spectrum.length-1;n++){
   const contrast=spectrum[n]-Math.max(spectrum[n-1],spectrum[n+1]);
   if(contrast>0)bins[n%12]+=contrast;
  }
  const peak=Math.max(...bins);
  if(peak<.001)continue;
  for(let i=0;i<12;i++)chroma[i]+=Math.max(0,bins[i]-.1*peak)/Math.max(.012,peak);
 }
 if(chroma.filter(v=>v>.13*Math.max(...chroma)).length<3)return -1;
 // Correlate aggregate pitch classes with Krumhansl-Kessler key profiles.
 function normalize(xs){
  const mean=xs.reduce((s,x)=>s+x,0)/12;
  const norm=Math.hypot(...xs.map(x=>x-mean))||1;
  return xs.map(x=>(x-mean)/norm);
 }
 const profiles=[
  normalize([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]),
  normalize([6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
 ];
 const values=normalize(chroma);
 const scores=Array.from({length:24},(_,id)=>({
  // A bare root and fifth cannot distinguish major from minor.
  id,score:profiles[Math.floor(id/12)].reduce((s,w,i)=>s+w*values[(id+i)%12],0)
   +.32*(chroma[(id+(id<12?4:3))%12]-chroma[(id+(id<12?3:4))%12])/Math.max(...chroma)
 })).sort((a,b)=>b.score-a.score);
 const best=scores[0].id;
 const third=chroma[(best+(best<12?4:3))%12];
 if(chroma[best%12]<.72*Math.max(...chroma) || third<.045*Math.max(...chroma) || third<1.8*chroma[(best+(best<12?3:4))%12])return -1;
 return scores[0].score>.62 && scores[0].score-scores[1].score>.055?scores[0].id:-1;
}

const pitches='C C# D D# E F F# G G# A A# B'.split(' ');
const keyNames=pitches.concat(pitches.map(p=>p+'m'));
function keyRelation(a,b){
 const x=keyNames.indexOf(a),y=keyNames.indexOf(b);
 if(x<0||y<0)return '';
 if(x===y)return 'same';
 const distance=(y-x+24)%12;
 if((x<12)===(y<12))return distance===5||distance===7?'neighbour':'different';
 return distance===(x<12?9:3)?'relative':'different';
}
function harmonicAdvice(a,b){
 const relation=keyRelation(a,b);
 if(!relation)return '';
 if(relation==='same')return 'Both start in '+a+'. Try layering the melodies.';
 if(relation==='neighbour')return 'Neighbouring keys ('+a+' → '+b+'). Try a longer blend.';
 if(relation==='relative')return 'Relative keys ('+a+' → '+b+'). Listen for shared notes.';
 return 'Different keys ('+a+' → '+b+'). Try overlapping drums before the next melody.';
}
if(typeof module!=='undefined')module.exports={estimateKey,keyNames,harmonicAdvice};

function keyControl(row,track){
 const field=document.createElement('select');
 field.setAttribute('aria-label','Key for '+track.name);
 field.add(new Option('Key',''));
 for(const name of keyNames)field.add(new Option(name,name));
 row.children[3].replaceChildren(field);
 track.refreshKey=()=>{
  field.value=track.key||'';
  field.title=track.key?(track.manualKey?'Manual key':'Estimated key · check by ear'):'Choose a key if known';
  field.classList.toggle('estimated',!!track.key&&!track.manualKey);
 };
 field.onchange=()=>{
  track.manualKey=true;
  track.key=field.value;
  track.refreshKey();
  setPlanner.update(track);
 };
 track.refreshKey();
}
