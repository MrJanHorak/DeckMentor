// A local challenge uses the listener's manual anchors, never a guessed downbeat.
courses.push({
 name:'Mix your own pair',stage:'5 · Your library',drill:true,personal:true,steps:[
  ['localPair','Load two different local songs within 8% tempo range. Mark beat 1 on both paused decks.','Choose steady 4/4 songs. Open Beat grid below each deck and mark the start of a phrase.'],
  ['localCue','Move the crossfader fully left. Select the first section on each paused deck.','Click the first block below each waveform. Leave Sync and loops off.'],
  ['localStart','Play A. Match B’s tempo manually to within 0.25 BPM.','Move the tempo slider on B. Double-click A’s slider to reset its speed.'],
  ['localLaunch','Start B when A reaches the next section. Keep the fader left.','Use the section countdown. If you miss, pause B and click its first block again.'],
  ['localHold','Centre the crossfader. Hold the beat alignment for four seconds.','Nudge B if the kicks sound doubled. Correct the speed if they drift apart.'],
  ['localFinish','Fade fully to B. Listen for the change in bass.','Try lowering A’s LOW as B takes over.'],
  ['check','Did the handover sound clean? Press Checked to log it.','The coach follows your markers. If your ears disagree with the grid, check later downbeats and correct the BPM.']
 ]
});

function personalLaunch(a,b){
 if(!a.source || cross.value>=-90 || Math.abs(b.beats)>.03)return false;
 const nearest=Math.round(a.beats/32);
 return nearest>=1 && Math.abs(a.beats-32*nearest)<=.25;
}

function checkPersonal(dt){
 const fail=message=>{held=0;return [false,message]};
 if(!a.track?.file || !b.track?.file || a.track===b.track)return fail('Use Add music to load a different local file on each deck.');
 if(a.track.anchor==null || b.track.anchor==null)return fail('Set beat 1 in the Beat grid on both decks.');
 if(a.loop||b.loop||a.lock||b.lock)return fail('Switch off Sync and loops on both decks.');
 if(Math.abs(a.track.bpm/b.track.bpm-1)>.08001)return fail('Choose closer tempos so B can match A with the slider.');
 if(a.buffer.duration-a.track.anchor<32*60/a.track.bpm+5 || b.buffer.duration-b.track.anchor<5)
  return fail('Mark an earlier downbeat or use longer tracks.');
 const matched=Math.abs(a.bpm-b.bpm)<=.25;
 const readyB=!b.source && Math.abs(b.beats)<.03;
 switch(rule()){
  case 'localPair':
   if(a.source||b.source)return fail('Pause both decks to prepare your pair.');
   return [true,''];
  case 'localCue':return [!a.source && Math.abs(a.beats)<.03 && readyB && cross.value<-90,''];
  case 'localStart':return [a.source && readyB && matched && cross.value<-90,''];
  case 'localLaunch':
   if(!a.source)return fail('Start A from the first section.');
   if(!matched)return fail('Match the tempos before launching B.');
   if(b.source&&!b.personalStart)return fail('Missed the boundary. Pause B and reselect its first section.');
   return [b.source && b.personalStart,''];
  case 'localHold':{
   if(!a.source || !b.source || Math.abs(+cross.value)>=12)return fail('Play both decks with the fader centred.');
   if(!matched)return fail('Match the speeds before nudging.');
   const gap=b.beats-a.beats;
   if(Math.abs(gap-Math.round(gap))>=.09)return fail('Nudge B to line up the beats.');
   held+=dt;
   return [held>=4,'Aligned · '+Math.min(4,held).toFixed(1)+' / 4 seconds'];
  }
  case 'localFinish':return [a.source && b.source && cross.value>90,''];
 }
 return [false,''];
}
