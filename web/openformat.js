// Append only so existing locally saved course IDs remain stable.
courses.push({
 name:'Double-time handoff',stage:'4 · Open format',drill:true,pair:[3,5],steps:[
  ['pair','Press Load drill pair for Night Bus → Slipstream. Start with the crossfader on A.','Pause both decks first. Keep Sync off and both tempo sliders centred.'],
  ['playA','Start Night Bus at 85 BPM. Count two quick taps per kick.','Slipstream runs at 170 BPM. The two tracks share a pulse.'],
  ['launch','Play B from the start on beat one after an eight-bar phrase.','Watch for bar 8, then play B as the counter returns to bar 1.'],
  ['middle','Move to the centre and listen for the shared pulse.','Each slow beat should line up with every other fast beat.'],
  ['right','Fade fully to B and let the faster drums take over.','Count the faster kicks now. Listen for a steady two-to-one relationship.'],
  ['check','Did the faster rhythm land cleanly? Press Checked to finish.','If the kicks sounded doubled, repeat and launch B a little earlier or later.']
 ]
},{
 name:'Pop to electronic cut',stage:'4 · Open format',drill:true,pair:[2,4],steps:[
  ['pair','Press Load drill pair for Soft Focus → Voltage. Start with the crossfader on A.','Pause both decks. Keep their original tempos of 104 and 128 BPM.'],
  ['playA','Start Soft Focus and listen for the fill in bar eight.','This gap is too wide for a small tempo adjustment. Leave Sync off.'],
  ['cut','Start B on the next eight-bar boundary and cut fully right within one beat.','Keep the fader left until you press Play on B. Cut across in one movement.'],
  ['check','Did the new downbeat replace the old one without a gap? Press Checked to finish.','Record another attempt and listen back to the beat immediately before the cut.']
 ]
},{
 name:'Half-time bass swap',stage:'4 · Open format',drill:true,pair:[5,3],steps:[
  ['pair','Load the drill pair for Slipstream → Night Bus. Keep Sync off.','Pause both decks. The drill uses the original 170 and 85 BPM.'],
  ['playA','Start A. Count every other kick to hear the slower pulse.','Count one and two and three and four and. The numbers are the slower beat.'],
  ['lowB','Turn B’s LOW fully down to leave room for A’s bass.','Keep the crossfader left.'],
  ['launch','Start B on beat one after bar eight.','Cue B first. One slow beat should cover two fast beats.'],
  ['halfPulse','Centre the fader. Keep the two-to-one pulse aligned for four slow beats.','Use a nudge on B if the kicks are apart. Keep B’s LOW down.'],
  ['lowA','Cut A’s LOW on the next strong beat.','Let the slower bassline take over.'],
  ['bassB','Restore B’s LOW to centre.','Double-click the slider to reset it.'],
  ['right','Move fully to B to finish the handover.','Listen for the slower groove.'],
  ['check','Did the groove slow down without a doubled bassline? Press Checked to log the drill.','Record a second attempt and compare the handovers by ear.']
 ]
});

// Sample the launch at Play, before a fast fader cut can change the mix.
function launchOnPhrase(outgoing,incoming){
 const at=outgoing.beats;
 return !!outgoing.source && incoming.time()<.02 && cross.value<-90 &&
  at>=31.7 && Math.abs(at-32*Math.round(at/32))<=.25;
}

function checkHandoff(pair,dt){
 const ready=a.id===pair[0] && b.id===pair[1] && !a.lock && !b.lock &&
  !a.loop && !b.loop && Math.abs(a.rate-1)<.001 && Math.abs(b.rate-1)<.001;
 if(!ready){
  held=0;
  return [false,'Use Load drill pair. Keep original speeds, loops and Sync off.'];
 }
 if(rule()==='pair')return [!a.source&&!b.source&&a.time()===0&&b.time()===0&&cross.value<-90,''];
 if(rule()==='playA')return [a.source&&!b.source&&cross.value<-90,''];
 if(rule()==='launch'||rule()==='cut'){
  if(!a.source)return [false,'Play A to start the phrase.'];
  if(!b.source){
   return [false,cross.value>=-90?'Move the crossfader back to A.':''];
  }
  if(!b.onPhrase)return [false,'Cue B, move fully left and try again after bar 8.'];
  if(rule()==='launch')return [true,''];
  if(b.beats>1)return [false,'Cut sooner. Cue B and move fully left for another try.'];
  return [cross.value>90,'Cut fully right now.'];
 }
 if(rule()==='halfPulse'){
  const phase=a.beats-2*b.beats;
  const close=Math.abs(phase-Math.round(phase))<.12;
  const setup=a.source && b.source && Math.abs(+cross.value)<12 && +$('#low1').value<=-24;
  held=setup && close?held+dt*b.bpm/60:0;
  return [held>=4,!setup?'Play both decks with the fader centred and B’s LOW down.':
   !close?'Nudge B until each slow beat lands on a fast beat.':
   'Shared pulse · '+Math.min(4,held).toFixed(1)+' / 4 slow beats'];
 }
 return [null,''];
}
