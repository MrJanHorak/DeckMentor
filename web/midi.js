// Input subset of the Mixxx original Pioneer DDJ-SB mapping.
// Use the same decoder in practice and diagnostic mode.
function decodeSB(status,key,v){
 if(status===0xb6 && (key===23||key===24)){
  const deck=decks[key-23];
  return {deck,topic:'Filter',run:()=>setRange($('#filter'+deck.i),Math.round((v-64)*100/(v<64?64:63)))};
 }
 if(status===0xb6 && key===31)return {topic:'Fade',run:()=>setRange(cross,Math.round(v*200/127-100))};
 if((status===0x97||status===0x98) && (key<=3 || (key>=8&&key<=11))){
  const deck=decks[status-0x97];
  return {deck,topic:'Pads',detail:(key>=8?'Clear ':'Pad ')+(key%4+1),run:()=>usePad(deck,key%4,key>=8)};
 }
 const deck=decks[status&15];
 if(!deck)return;
 const type=status&240;
 if(type===144){
  if(key===84)return {deck,topic:'PFL',run:()=>$('#pfl'+deck.i).click()};
  const topic={11:'Play',12:'Cue',88:'Sync'}[key];
  if(topic)return {deck,topic,run:()=>deck.find('.'+topic.toLowerCase()).click()};
 }
 if(type===176){
  if(key===0)return {deck,topic:'Tempo',run:()=>setRange(deck.slider,(64-v)/8)};
  if(key===33)return {deck,topic:'Jog',run:()=>{if(v!==64)deck.seek(deck.time()+(v-64)*.003)}};
  if(key===19)return {deck,topic:'Level',run:()=>setRange($('#gain'+deck.i),v*100/127)};
  const topic={7:'High',11:'Mid',15:'Low'}[key];
  if(topic)return {deck,topic,run:()=>setRange($('#'+topic.toLowerCase()+deck.i),(v-64)*(topic==='Low'?30:24)/64)};
 }
}

// Test raw input before dispatch. Never write a hardware calibration or move a deck.
const inputCheck=(()=>{
 const steps=[['Fade',null,'Crossfader']];
 for(const i of [0,1]){
  for(const topic of ['Tempo','Filter','Low','Level','Play','PFL']){
   steps.push([topic,i,'Deck '+names[i]+' · '+(topic==='Level'?'Channel fader':topic)]);
  }
 }
 const box=$('#rangeCheck'),progress=$('#rangeProgress'),prompt=$('#rangePrompt');
 let index,low,high,port;
 function next(){
  low=128;high=-1;
  progress.max=steps.length;
  progress.value=index;
  render();
 }
 function reset(){
  index=0;port=null;
  next();
 }
 function render(){
  const step=steps[index];
  if(!step){
   prompt.textContent='13/13 received · Restore the physical controls to match the screen before leaving test mode.';
   return;
  }
  const [topic,,label]=step;
  const action=['Play','PFL'].includes(topic)?'Press once.':
   low>4||high<123?'Sweep fully in both directions.':
    topic==='Level'?'Return to the bottom.':'Return to centre.';
  prompt.textContent=(index+1)+' / '+steps.length+' · '+label+' · '+action+
   (high>=0?' Range '+low+'–'+high+' of 127.':'');
 }
 function receive(control,value,source){
  if(!control||!steps[index]||value<0||value>127)return;
  const [topic,deck]=steps[index];
  if(topic!==control.topic||(deck!==null&&deck!==control.deck?.i))return;
  if(port && source!==port)return;
  port=source;
  low=Math.min(value,low);high=Math.max(value,high);
  if(['Play','PFL'].includes(topic) ||
   (low<=4 && high>=123 && (topic==='Level'?value<=4:Math.abs(value-64)<=3))){
   index++;
   next();
  }else render();
 }
 $('#repeatCheck').onclick=reset;
 return {receive,show(active){box.hidden=!active;reset()},
  reconnect(inputs){if(port&&!inputs.includes(port))reset()}};
})();

function midi({data:[status,key,v],target}){
 const type=status&240;
 if(type!==176 && !(type===144 && v>0))return;
 const control=decodeSB(status,key,v);
 if(!panel.open || !$('#testMidi').checked)return control?.run();
 inputCheck.receive(control,v,target);
 const bytes=[status,key,v].map(n=>n.toString(16).toUpperCase().padStart(2,'0')).join(' ');
 let label='Unmapped input';
 if(control){
  const {topic,deck,detail}=control;
  const matches=chart.querySelectorAll('[data-key="'+topic+'"]');
  const group=topic==='Fade'?matches[1]:matches[deck.i]||matches[0];
  if(!group.classList.contains('selected'))group.onclick();
  label=(deck?'Deck '+names[deck.i]+' · ':'')+(detail||topics[topic][0]);
 }
 $('#midiEvent').textContent=label+' · value '+v+' · MIDI '+bytes;
}

function midiStatus(message){
 $('#deviceName').textContent=message;
 say(message);
}
$('#testMidi').onchange=()=>{
 inputCheck.show($('#testMidi').checked);
 $('#midiEvent').textContent=$('#testMidi').checked?'Move a control. MIDI input is isolated until you close the guide.':'';
};
panel.onclose=()=>{
 inputCheck.show(false);
 $('#testMidi').checked=false;
 $('#midiEvent').textContent='';
};
let midiAccess;
async function connectSB(){
 ctx.resume();
 try{
  midiAccess??=await navigator.requestMIDIAccess();
  const bind=()=>{
   const devices=[];
   for(const port of midiAccess.inputs.values()){
    if(!/\bDDJ[- ]?SB\b/i.test(port.name))continue;
    if(port.state==='connected'){
     if(port.onmidimessage!==midi)port.onmidimessage=midi;
     devices.push(port);
    }else if(port.onmidimessage===midi)port.onmidimessage=null;
   }
   inputCheck.reconnect(devices);
   $('#midi').textContent=devices.length?'● DDJ-SB':'Connect DDJ-SB';
   midiStatus(devices.length?'Connected · '+devices.map(p=>p.name).join(', '):'No original DDJ-SB found. Check USB and close other DJ apps.');
  };
  midiAccess.onstatechange=bind;bind();
 }catch{
  midiStatus('MIDI unavailable. Check permission in Chrome or Edge, or use the on-screen controls.');
 }
}
$('#midi').onclick=$('#checkDevice').onclick=connectSB;
