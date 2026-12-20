// Party view reads the planner's live order. No autoplay or automatic mixing.
const partyView=(()=>{
 const panel=document.querySelector('#party');
 const queue=document.querySelector('#partyQueue');
 let selected=null,previousState='',lastUpdate=-Infinity;
 const goal=document.querySelector('#energyGoal'),pick=document.querySelector('#pickSuggestion');
 const note=document.querySelector('#suggestionNote');
 function suggest(items){
  pick.hidden=true;
  const playing=decks.filter(d=>d.source);
  if(playing.length!==1){
   note.textContent='Play one deck to compare its live tempo with your set.';
   return;
  }
  const deck=playing[0],id=setPlanner.identity(deck.track);
  const energy=items.find(item=>item.id===id)?.energy??deck.track.energy??3;
  const target=Math.min(5,Math.max(1,energy+Number(goal.value)));
  const best=nextInSet({id,energy,bpm:deck.bpm,key:deck.track.key},items,setPlanner.resolve,target);
  if(!best){
   note.textContent='Check the playing BPM and add another available song with a BPM to My set.';
   return;
  }
  note.textContent=names[deck.i]+' at '+deck.bpm.toFixed(1)+' BPM · Target '+target+
    '/5 · Pick '+best.item.energy+'/5. '+best.advice;
  pick.hidden=false;
  pick.textContent='Select '+best.item.name;
  pick.onclick=()=>{
   selected=best.item;
   refresh();
   queue.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  };
 }
 goal.onchange=()=>suggest(setPlanner.entries());
 function refresh(){
  const items=setPlanner.entries();
  suggest(items);
  if(!items.includes(selected))selected=items[0]||null;
  queue.replaceChildren();
  for(const [index,item] of items.entries()){
   const button=document.createElement('button');
   button.textContent=(index+1)+' · '+item.name;
   button.setAttribute('aria-pressed',String(item===selected));
   button.onclick=()=>{
    selected=item;refresh();
    queue.querySelector('[aria-pressed=true]').focus({preventScroll:true});
   };
   queue.append(button);
  }
  const track=selected&&setPlanner.resolve(selected);
  document.querySelector('#partyName').textContent=selected?.name||'Build your queue';
  document.querySelector('#partyDetail').textContent=!selected?'Use + Set in the library below.':
   !track?'Reselect this track with Add music.':
   [track.bpm?track.bpm+' BPM':'Check BPM',track.key,'Energy '+selected.energy+'/5'].filter(Boolean).join(' · ');
  for(const deck of decks){
   const button=document.querySelector('#stage'+deck.i);
   button.disabled=!track||!!deck.source;
   button.textContent=deck.source?names[deck.i]+' playing':'Load '+names[deck.i];
   button.onclick=()=>{if(track&&!deck.source)deck.load(tracks.indexOf(track))};
  }
  document.querySelector('#skipTrack').disabled=!selected||items.at(-1)===selected;
 }
 document.querySelector('#skipTrack').onclick=()=>{
  const items=setPlanner.entries();
  selected=items[items.indexOf(selected)+1]||selected;
  refresh();
  queue.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
 };
 function update(now){
  if(panel.hidden||now-lastUpdate<180)return;
  soundCheck.tick(now);
  lastUpdate=now;
  const state=decks.map(d=>d.source?[d.id,d.bpm.toFixed(1),d.track.key].join('/'):'-').join('|');
  if(state!==previousState){previousState=state;refresh()}
  for(const deck of decks){
   const remaining=document.querySelector('#remaining'+deck.i);
   if(!deck.buffer)continue;
   const seconds=Math.max(0,Math.ceil((deck.buffer.duration-deck.time())/deck.rate));
   remaining.textContent=names[deck.i]+' · '+(deck.loop?'Loop':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'));
   remaining.classList.toggle('ending',!!deck.source&&!deck.loop&&seconds<=20);
  }
 }
 function toggle(on){
  panel.hidden=!on;
  if(on){
   refresh();
   soundCheck.refresh();
   say('Choose the next track, then load a paused deck. Press Play when ready.');
  }
 }
 return {update,toggle,refresh};
})();
