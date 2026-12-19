// One pad bank per track, shared by both decks. Store positions in source seconds.
function loadPads(deck){
 const track=deck.track;
 if(!track.pads){
  track.padKey='deckmentor-pads-v1:'+setPlanner.identity(track);
  let saved;
  try{saved=JSON.parse(localStorage.getItem(track.padKey))}catch{}
  track.pads=Array.from({length:4},(_,i)=>{
   const entry=Array.isArray(saved)&&saved[i];
   return entry && Number.isFinite(entry.at) && entry.at>=0 && entry.at<deck.buffer.duration &&
    typeof entry.loop==='boolean' ? entry : null;
  });
 }
 renderPads(deck);
}

function renderPads(deck){
 const row=deck.find('.pads');
 row.replaceChildren();
 deck.track.pads.forEach((entry,i)=>{
  const pad=document.createElement('button');
  const label=entry ? (entry.loop?'Loop':'Cue')+' '+Math.floor(entry.at/60)+':'+String(Math.floor(entry.at%60)).padStart(2,'0') : '+ Save';
  pad.textContent=(i+1)+' · '+label;
  pad.classList.toggle('saved',!!entry);
  pad.title=entry?'Jump to '+entry.at.toFixed(2)+' s · Shift-click to clear':'Save this position or active four-beat loop';
  pad.setAttribute('aria-label','Deck '+names[deck.i]+' pad '+(i+1)+' '+label);
  pad.onclick=e=>usePad(deck,i,e.shiftKey);
  row.append(pad);
 });
}

function usePad(deck,i,clear){
 if(!deck.buffer)return;
 const track=deck.track,entry=track.pads[i];
 if(clear){
  if(!entry)return;
  track.pads[i]=null;
 }else if(!entry){
  const at=deck.loop?Math.max(0,deck.loop-240/track.bpm):deck.time();
  if(at>=deck.buffer.duration)return;
  track.pads[i]={at,loop:!!deck.loop};
 }else{
  const end=entry.at+240/track.bpm;
  if(entry.loop && (!track.bpm || end>deck.buffer.duration+1e-6))
   return say('Check the BPM. Four beats must fit after the saved loop start.');
  deck.seek(entry.at);
  if(entry.loop){
   deck.loop=end;
   deck.find('.loop').classList.add('lit');
   deck.applyLoop();
  }
  return;
 }
 for(const d of decks)if(d.track===track)renderPads(d);
 try{
  localStorage.setItem(track.padKey,JSON.stringify(track.pads));
  say('Pad '+(i+1)+(clear?' cleared.':' saved. Shift-click to clear.'));
 }catch{say('Pad changes are temporary because browser storage is unavailable.')}
}
