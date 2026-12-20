// Compare original tempos. These are rehearsal suggestions, never deck commands.
function transitionAdvice(from,to){
 const a=from.bpm, b=to.bpm;
 if(!(a>0 && b>0))return 'Enter both BPM values in the library to compare tempos.';
 const ratio=b/a;
 const change=100*(a/b-1);
 const pulse=Math.abs(Math.log2(ratio));
 let hint;
 if(Math.abs(pulse-1)<=Math.log2(1.025)){
  const fast=ratio>1?'incoming':'outgoing';
  const exact=pulse===1;
  hint=(exact?'Shared pulse':'Near half-time')+' · Count two beats of the '+fast+
   ' track for each slower beat. Leave Sync off.'+
   (exact?'':' Check for drift in headphones.');
 }else if(Math.abs(change)<=6){
  const setup=Math.abs(change)<.05?'Match the downbeats.':
   'Try '+(change>0?'+':'')+change.toFixed(1)+'% on the incoming tempo slider.';
  hint='EQ blend · '+setup+' Swap basslines over eight bars.';
 }else{
  hint='Quick cut · Leave Sync off. Cue a clean first beat and switch at the end of a phrase.';
 }
 const keys=harmonicAdvice(from.key,to.key);
 if(keys)hint+=' '+keys;
 if(to.energy-from.energy>=2)hint+=' Big energy lift. Save it for a room ready to move.';
 if(from.energy-to.energy>=2)hint+=' Energy drops here. Try it as a breather.';
 return hint;
}

// Stable ties preserve the planned order. Missing keys are neutral.
function nextInSet(from,items,resolve,target){
 if(!(from.bpm>0))return null;
 let best=null;
 for(const item of items){
  if(item.id===from.id)continue;
  const track=resolve(item);
  if(!track || !(track.bpm>0))continue;
  const change=Math.abs(from.bpm/track.bpm-1)*100;
  const shared=Math.abs(Math.abs(Math.log2(track.bpm/from.bpm))-1)<=Math.log2(1.025);
  const tempo=change<=6?change:shared?8:18+Math.min(change/10,5);
  const harmony=keyRelation(from.key,track.key);
  const cost=tempo+Math.abs(item.energy-target)*4+
   (harmony==='different'?4:harmony? -2:0);
  if(!best||cost<best.cost)best={item,cost,advice:transitionAdvice(from,
   {bpm:track.bpm,key:track.key,energy:item.energy})};
 }
 return best;
}
