// Use the master fader gains, so playing a deck only in PFL does not start a blend.
// Keep aggregate counters instead of retaining a stream of per-frame events.
function blendTracker(report){
 let active=null;
 function finish(){
  if(active && active.duration>=.6)report(active);
  active=null;
 }
 function sample(at,a,b){
  if(!a.source || !b.source || a.volume.gain.value<.1 || b.volume.gain.value<.1){
   finish();
   return;
  }
  if(active && (active.a!==a.track || active.b!==b.track || at-active.last>.5))finish();
  if(!active){
   active={a:a.track,b:b.track,start:at,last:at,duration:0,aligned:0,drift:0,
    offset:0,unverified:0,shared:0,wide:0,assisted:false};
  }
  const dt=at-active.last;
  active.last=at;
  active.duration+=dt;
  active.assisted ||= !!(a.lock || b.lock);
  if(a.track.file || b.track.file || !a.bpm || !b.bpm){
   active.unverified+=dt;
  }else if(Math.abs(Math.abs(Math.log2(a.bpm/b.bpm))-1)<=Math.log2(1.025)){
   active.shared+=dt;
  }else if(Math.abs(a.bpm/b.bpm-1)>.08){
   active.wide+=dt;
  }else if(Math.abs(a.bpm-b.bpm)>.25){
   active.drift+=dt;
  }else{
   const beats=b.beats-a.beats;
   if(Math.abs(beats-Math.round(beats))<.09)active.aligned+=dt;
   else active.offset+=dt;
  }
 }
 return {sample,finish};
}

function blendTip(result){
 if(result.unverified)return ['Listen by ear','Listen for a double kick. The local tracks have no verified beat grid.'];
 if(result.shared>=result.duration/2)return ['Shared pulse','Listen for two fast beats against each slow beat.'];
 if(result.wide>=result.duration/2)return ['Tempo change','Listen for a clean change on the first beat of a phrase.'];
 if(result.drift>=result.duration/4)return ['Check tempo','Do the kicks move apart? Match speed with the tempo slider before nudging.'];
 if(result.offset>=result.duration/4)return ['Check timing','If the kicks stay apart, practise nudging the incoming deck.'];
 if(result.aligned>=result.duration*.75)return ['Beats together','Listen for the bass handover. Can you hear both basslines competing?'];
 return ['Listen again','Listen for a clear downbeat as the second track comes in.'];
}

function replayMoment(at){
 const player=document.querySelector('#review audio');
 if(player.hidden)return;
 if(decks.some(d=>d.source)||demo.length){
  say('Pause both decks and stop the example before replaying.');
  return;
 }
 player.currentTime=Math.max(0,at-4);
 player.play().then(()=>say('Replaying from the lead-in. Listen for the handover.')).catch(error=>{
  if(error.name!=='AbortError')say('Use the audio player to start playback.');
 });
}

function showBlend(result){
 const [title,tip]=blendTip(result);
 const card=document.createElement('article');
 const heading=document.createElement('b');
 heading.textContent=title;
 const tracks=document.createElement('small');
 tracks.textContent=result.a.name+' + '+result.b.name;
 const detail=document.createElement('p');
 detail.textContent=tip;
 const replay=document.createElement('button');
 const t=Math.floor(result.start);
 replay.textContent='▶ Replay '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
 replay.onclick=()=>replayMoment(result.start);
 const length=document.createElement('small');
 length.textContent=result.duration.toFixed(1)+' s'+(result.assisted?' · Sync used':'');
 const row=document.createElement('div');
 row.className='spread';
 row.append(replay,length);
 card.append(heading,tracks,detail,row);
 const drill=title==='Beats together'?'Bass swap':
  (title==='Check timing'||title==='Check tempo')?'Beatmatch by ear':null;
 if(drill){
  const practice=document.createElement('button');
  practice.textContent='Practise · '+drill;
  practice.className='drill';
  practice.onclick=()=>{
   document.querySelector('#review audio').pause();
   switchTo(1);
   menu.value=String(courses.findIndex(c=>c.name===drill));
   restart();
  };
  card.append(practice);
 }
 document.querySelector('#blends').append(card);
}

const recordedBlends=blendTracker(showBlend);
