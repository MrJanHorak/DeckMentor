// Anchors are seconds in the original file, independent of the playback rate.
const gridKey=track=>'deckmentor-grid-v1:'+setPlanner.identity(track);
function restoreGrid(track){
 try{
  const saved=JSON.parse(localStorage.getItem(gridKey(track)));
  if(Number.isFinite(saved?.at) && saved.at>=0 && Number.isFinite(saved.bpm) &&
    saved.bpm>=40 && saved.bpm<=250){
   track.anchor=saved.at;
   track.bpm=saved.bpm;
  }
 }catch{}
}
function saveGrid(track){
 try{
  if(track.anchor==null)localStorage.removeItem(gridKey(track));
  else localStorage.setItem(gridKey(track),JSON.stringify({at:track.anchor,bpm:track.bpm}));
  return true;
 }catch{return false}
}
function editGrid(deck,at){
 const track=deck.track;
 if(!track?.file)return;
 if(decks.some(d=>d.track===track && d.source))return say('Pause this track on both decks before editing its grid.');
 if(at!=null && !track.bpm)return say('Enter BPM in the library before marking beat one.');
 if(at!=null && (!Number.isFinite(at)||at<0||at>=deck.buffer.duration))return;
 for(const d of decks){
  d.unsync();
  if(d.track===track)d.loopOff();
 }
 track.anchor=at;
 const saved=saveGrid(track);
 say(!saved?'Storage unavailable. Grid changes apply to this tab only.':
  at==null?'Manual grid cleared.':'Beat one marked. Check a later kick to confirm the BPM.');
}

function setupGrid(deck){
 const panel=deck.find('.gridPanel');
 const wave=panel.querySelector('canvas');
 const find=panel.querySelector('.findBeat');
 find.onclick=()=>{
  if(deck.source || !deck.track?.file)return;
  const at=suggestDownbeat(deck.buffer,deck.track.bpm);
  if(at==null)return say('No clear repeating accent. Select a kick manually.');
  deck.seek(at);
  say('Possible beat one. Listen, then pause and select Set beat 1 to save.');
 };
 const mark=panel.querySelector('.markBeat');
 const clear=panel.querySelector('.clearBeat');
 const text=panel.querySelector('output');
 mark.onclick=()=>editGrid(deck,deck.time());
 clear.onclick=()=>editGrid(deck,null);
 for(const button of panel.querySelectorAll('[data-move]')){
  button.onclick=()=>editGrid(deck,deck.track.anchor+Number(button.dataset.move));
 }
 const span=2;
 let origin=0,last='';
 wave.onclick=e=>{
  if(deck.source)return say('Pause to select a kick in the zoomed waveform.');
  deck.seek(origin+span*e.offsetX/wave.clientWidth);
 };
 return ()=>{
  const track=deck.track;
  panel.hidden=!track.file;
  if(!track.file){panel.open=false;return}
  if(!panel.open)return;
  const time=deck.time(),at=track.anchor;
  const state=[deck.version,Math.floor(time*30),at,track.bpm,!!deck.source].join('/');
  if(state===last)return;
  last=state;
  find.disabled=mark.disabled=!!deck.source || !track.bpm;
  clear.disabled=!!deck.source || at==null;
  for(const button of panel.querySelectorAll('[data-move]')){
   const next=at+Number(button.dataset.move);
   button.disabled=!!deck.source || at==null || next<0 || next>=deck.buffer.duration;
  }
  text.textContent=at==null?'Pause and select a kick.':'Beat one · '+at.toFixed(3)+' s';
  origin=time-span/2;
  const pen=wave.getContext('2d'), width=wave.width, height=wave.height;
  pen.clearRect(0,0,width,height);
  const data=deck.buffer.getChannelData(0),rate=deck.buffer.sampleRate;
  pen.fillStyle='#637993';
  for(let x=0;x<width;x+=2){
   const start=Math.max(0,Math.floor((origin+span*x/width)*rate));
   const end=Math.min(data.length,Math.floor((origin+span*(x+2)/width)*rate));
   let peak=0;
   for(let i=start;i<end;i+=3)peak=Math.max(peak,Math.abs(data[i]));
   pen.fillRect(x,height*(1-peak)/2,1,1+height*peak);
  }
  if(at!=null && track.bpm){
   const beat=60/track.bpm;
   for(let n=Math.ceil((origin-at)/beat);n<=(origin+span-at)/beat;n++){
    const t=at+n*beat;
    if(t<0||t>deck.buffer.duration)continue;
    const x=(t-origin)*width/span;
    pen.fillStyle=n%4?'#49e2c4':'#ffdb97';
    pen.fillRect(x-2,0,4,height);
    pen.fillRect(x-6,0,12,n%4?6:14);
   }
  }
  pen.fillStyle='white';pen.fillRect(width/2-1,0,2,height);
 };
}
