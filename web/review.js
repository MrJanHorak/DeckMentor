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
  active.manualGrid ||= !!(a.track.file || b.track.file);
  let issue=null;
  if((a.track.file && a.track.anchor==null) || (b.track.file && b.track.anchor==null) || !a.bpm || !b.bpm){
   active.unverified+=dt;
  }else if(Math.abs(Math.abs(Math.log2(a.bpm/b.bpm))-1)<=Math.log2(1.025)){
   active.shared+=dt;
  }else if(Math.abs(a.bpm/b.bpm-1)>.08){
   active.wide+=dt;
  }else if(Math.abs(a.bpm-b.bpm)>.25){
   active.drift+=dt;
   issue='tempo drift';
  }else{
   const beats=b.beats-a.beats;
   if(Math.abs(beats-Math.round(beats))<.09)active.aligned+=dt;
   else {active.offset+=dt;issue='beat offset'}
  }
  if(!issue)active.run=null;
  else{
   if(active.run?.issue!==issue)active.run={issue,start:at-dt,duration:0};
   active.run.duration+=dt;
   if(active.run.duration>(active.longest?.duration||0))active.longest={...active.run};
  }
 }
 return {sample,finish};
}

function blendTip(result){
 if(result.unverified)return ['Listen by ear','Listen for a double kick. Mark beat one on each local track for timing scores.'];
 if(result.shared>=result.duration/2)return ['Shared pulse','Listen for two fast beats against each slow beat.'];
 if(result.wide>=result.duration/2)return ['Tempo change','Listen for a clean change on the first beat of a phrase.'];
 if(result.drift>=result.duration/4)return ['Check tempo','Do the kicks move apart? Match speed with the tempo slider before nudging.'];
 if(result.offset>=result.duration/4)return ['Check timing','If the kicks stay apart, practise nudging the incoming deck.'];
 if(result.aligned>=result.duration*.75)return ['Beats together','Listen for the bass handover. Can you hear both basslines competing?'];
 return ['Listen again','Listen for a clear downbeat as the second track comes in.'];
}

function replayMoment(at,lead=4){
 const player=document.querySelector('#review audio');
 if(player.hidden)return;
 if(decks.some(d=>d.source)||demo.length){
  say('Pause both decks and stop the example before replaying.');
  return;
 }
 player.currentTime=Math.max(0,at-lead);
 player.play().then(()=>say(lead?'Replaying from the lead-in. Listen for the handover.':'Replaying from the selected time.')).catch(error=>{
  if(error.name!=='AbortError')say('Use the audio player to start playback.');
 });
 return true;
}

// Measure time on the grid, without assigning a quality grade to creative cuts.
function timingScore(result){
 if(result.duration<2 || result.unverified || result.wide || result.shared)return null;
 return {
  aligned:Math.round(100*result.aligned/result.duration),
  drift:Math.round(100*result.drift/result.duration),
  offset:Math.round(100*result.offset/result.duration),
  assisted:result.assisted
 };
}

function recommendation(scores){
 // Prioritise a recurring recent issue over an older average.
 const recent=scores.slice(-4);
 for(const field of ['drift','offset']){
  const other=field==='drift'?'offset':'drift';
  const count=recent.filter(s=>s[field]>=25 && s[field]>s[other]).length;
  if(count<3)continue;
  const pattern=count+' of your last '+recent.length+' blends';
  return field==='drift'?
   ['Beatmatch by ear',pattern+' had sustained tempo differences. Match speeds first. Aim for less than 25% drift on your next two blends.']:
   ['Recover a mix',pattern+' had beats apart at similar speeds. Try a short jog nudge. Aim for less than 25% offset on your next two blends.'];
 }
 const mean=field=>Math.round(scores.reduce((sum,x)=>sum+x[field],0)/scores.length);
 if(mean('aligned')<80){
  return mean('drift')>=mean('offset')?
   ['Beatmatch by ear','Speed differences cost you the most time. Match the tempo before nudging.']:
   ['Recover a mix','The speeds were close but the kicks were apart. Practise correcting the offset.'];
 }
 if(scores.some(x=>x.assisted))return ['Beatmatch by ear','Try the same handover with Sync off.'];
 return ['Phrase launch','Your beats stayed close. Try landing the next track on beat one.'];
}

function openDrill(name){
 document.querySelector('#review audio').pause();
 switchTo(1);
 menu.value=String(courses.findIndex(c=>c.name===name));
 restart();
}

const timingHistory=(()=>{
 const key='deckmentor-timing-v1';
 let scores=[];
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(saved))scores=saved.filter(x=>x && typeof x.assisted==='boolean' &&
   ['aligned','drift','offset'].every(k=>Number.isInteger(x[k]) && x[k]>=0 && x[k]<=100)).slice(-8);
 }catch{}
 function add(score){
  scores=[...scores,score].slice(-8);
  try{localStorage.setItem(key,JSON.stringify(scores))}catch{}
 }
 function render(){
  const box=document.querySelector('#focus');
  box.hidden=!scores.length;
  if(!scores.length)return;
  const [name,reason]=recommendation(scores);
  const average=Math.round(scores.reduce((total,x)=>total+x.aligned,0)/scores.length);
  box.querySelector('summary').textContent='Timing trend · '+average+'% in time';
  box.querySelector('small').textContent=scores.length+' scored · '+scores.filter(x=>x.assisted).length+' with Sync · oldest first';
  box.querySelector('p').textContent=reason;
  const bars=box.querySelector('div');
  bars.replaceChildren();
  for(const score of scores){
   const bar=document.createElement('span');
   bar.textContent=score.aligned+'%';
   bar.style.setProperty('--amount',score.aligned+'%');
   bar.title=score.assisted?'Sync used':'Manual';
   bars.append(bar);
  }
  const button=box.querySelector('button');
  button.textContent='Practise · '+name;
  button.onclick=()=>openDrill(name);
  box.querySelector('.clearScores').onclick=()=>{
   scores=[];
   try{localStorage.removeItem(key)}catch{}
   render();
  };
 }
 return {add,render};
})();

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
 const score=timingScore(result);
 const length=document.createElement('small');
 length.textContent=result.duration.toFixed(1)+' s'+(result.assisted?' · Sync used':'')+(score&&result.manualGrid?' · Manual grid':'');
 const row=document.createElement('div');
 row.className='spread';
 row.append(replay,length);
 card.append(heading,tracks);
 if(score){
  timingHistory.add(score);
  const value=document.createElement('div');
  value.className='score';
  value.textContent=score.aligned+'% in time';
  const breakdown=document.createElement('small');
  breakdown.textContent=score.drift+'% tempo drift · '+score.offset+'% beat offset';
  card.append(value,breakdown);
  const problem=result.longest;
  if(problem?.duration>=1){
   const moment=document.createElement('button');
   const seconds=Math.floor(problem.start);
   moment.className='replayIssue';
   moment.textContent='▶ '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+
    ' · '+problem.duration.toFixed(1)+' s '+problem.issue;
   moment.title='Replay the longest timing issue with a two-second lead-in';
   moment.onclick=()=>replayMoment(problem.start,2);
   card.append(moment);
  }
 }
 card.append(detail,row);
 const drill=title==='Shared pulse'?'Half-time bass swap':
  title==='Tempo change'?'Pop to electronic cut':
  title==='Beats together'?'Bass swap':
  title==='Check timing'?'Recover a mix':title==='Check tempo'?'Beatmatch by ear':null;
 if(drill){
  const practice=document.createElement('button');
  practice.textContent='Practise · '+drill;
  practice.className='drill';
  practice.onclick=()=>openDrill(drill);
  card.append(practice);
 }
 document.querySelector('#blends').append(card);
 mixMap.add(result,card);
}

const recordedBlends=blendTracker(showBlend);
