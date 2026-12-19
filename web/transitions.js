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
 if(from.key && from.key===to.key)hint+=' Both start in '+from.key+'.';
 if(to.energy-from.energy>=2)hint+=' Big energy lift. Save it for a room ready to move.';
 if(from.energy-to.energy>=2)hint+=' Energy drops here. Try it as a breather.';
 return hint;
}
