// Look for an accented pulse recurring every four beats, at the supplied BPM.
// Return a preview position only. An accent isn't necessarily the musical one.
function suggestDownbeat(buffer,bpm){
 if(!buffer || !Number.isFinite(bpm) || bpm<40 || bpm>250)return null;
 const hz=200,period=hz*240/bpm;
 const frames=Math.floor(Math.min(buffer.duration,60)*hz);
 if(frames<4*period)return null;
 const data=buffer.getChannelData(0),rate=buffer.sampleRate;
 const onset=new Float32Array(frames);
 let prev=0;
 for(let n=0;n<frames;n++){
  const start=Math.floor(n*rate/hz),end=Math.floor((n+1)*rate/hz);
  let energy=0;
  for(let i=start;i<end;i++)energy+=data[i]*data[i];
  const rms=Math.sqrt(energy/(end-start));
  onset[n]=Math.max(0,rms-prev);
  prev=rms;
 }
 // Allow a little timing variation, but require support from multiple bars.
 function peak(at){
  let best=Math.max(0,Math.round(at)-4);
  for(let n=best+1;n<=Math.round(at)+4 && n<frames;n++)if(onset[n]>onset[best])best=n;
  return best;
 }
 function strength(phase){
  let total=0;
  for(let t=phase%period;t<frames;t+=period)total+=onset[peak(t)];
  return total;
 }
 let phase=0,best=0;
 for(let n=0;n<period;n++){
  const score=strength(n);
  if(score>best){phase=n;best=score}
 }
 if(best<.02)return null;
 for(let beat=1;beat<4;beat++)if(strength(phase+beat*period/4)>.8*best)return null;
 const hits=[];
 for(let t=phase;t<frames;t+=period)hits.push(peak(t));
 const threshold=Math.max(.003,...hits.map(n=>onset[n]*.35));
 const strong=hits.filter(n=>onset[n]>=threshold);
 return strong.length>=4?strong[0]/hz:null;
}
if(typeof module!=='undefined')module.exports=suggestDownbeat;
