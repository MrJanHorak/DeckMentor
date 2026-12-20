// Compare the playback clocks, using A as reference. Only the included tracks
// have a verified beat at sample zero. Never infer a downbeat from a filename.
function timingAdvice(a,b){
 if(!a.bpm || !b.bpm)
  return ['Tempo unknown','Enter the original BPM for each local track in the library.'];
 const gap=b.bpm-a.bpm;
 if(Math.abs(gap)>.25){
  const ratio=b.bpm/a.bpm;
  if(Math.abs(Math.abs(Math.log2(ratio))-1)<=Math.log2(1.025))
   return ['Half-time mix','Count two beats of '+(ratio>1?'B':'A')+' for each beat of '+(ratio>1?'A':'B')+'. Leave Sync off.'];
  const target=(a.bpm/b.track.bpm-1)*100;
  if(Math.abs(target)>8.0001)
   return ['Wide tempo gap','Matching A is outside B’s slider range. Try a cut on beat one.'];
  return ['B is '+Math.abs(gap).toFixed(2)+' BPM '+(gap>0?'faster':'slower'),
   (gap>0?'Slow B down':'Speed B up')+' toward '+a.bpm.toFixed(2)+' BPM before nudging.'];
 }
 if((a.track.file && a.track.anchor==null) || (b.track.file && b.track.anchor==null))
  return ['Tempos close','Listen for two separate kicks. There is no verified grid yet. Open Beat grid and set beat 1.'];
 const beats=b.beats-a.beats;
 const offset=beats-Math.round(beats);
 if(Math.abs(offset)<.09)
  return ['Beats lined up','Listen for a single kick. Keep checking for drift over the next four bars.'];
 const ms=Math.round(Math.abs(offset)*60000/b.bpm);
 return ['B is about '+ms+' ms '+(offset>0?'early':'late'),
  'Try '+(offset>0?'− Nudge':'+ Nudge')+' on B, then listen again.'];
}

const timingPanel=document.querySelector('#timing');
let nextTimingCheck=0;
function updateTiming(now,enabled,a,b){
 const hidden=!enabled || !a.source || !b.source;
 if(timingPanel.hidden!==hidden)timingPanel.hidden=hidden;
 if(hidden){nextTimingCheck=0;return}
 if(now<nextTimingCheck)return;
 nextTimingCheck=now+200;
 const [title,advice]=timingAdvice(a,b);
 if(timingPanel.firstElementChild.textContent!==title)
  timingPanel.firstElementChild.textContent=title;
 if(timingPanel.lastElementChild.textContent!==advice)
  timingPanel.lastElementChild.textContent=advice;
}
