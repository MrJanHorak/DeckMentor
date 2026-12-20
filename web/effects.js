// Keep the centre position dry. Ramp the gains to avoid clicks when crossing it.
function channelEffects(ctx,input,filter,echo){
 const output=ctx.createGain(),dry=ctx.createGain();
 input.connect(dry).connect(output);
 function branch(type){
  const node=ctx.createBiquadFilter(),level=ctx.createGain();
  node.type=type;
  node.Q.value=-3;
  level.gain.value=0;
  input.connect(node).connect(level).connect(output);
  return {node,level};
 }
 const lp=branch('lowpass'),hp=branch('highpass');
 filter.oninput=()=>{
  const v=Number(filter.value)/100,amount=Math.min(1,Math.abs(v)*10);
  const now=ctx.currentTime;
  lp.node.frequency.setTargetAtTime(18000*Math.pow(1/120,Math.max(0,-v)),now,.015);
  hp.node.frequency.setTargetAtTime(30*Math.pow(160,Math.max(0,v)),now,.015);
  dry.gain.setTargetAtTime(1-amount,now,.015);
  lp.level.gain.setTargetAtTime(v<0?amount:0,now,.015);
  hp.level.gain.setTargetAtTime(v>0?amount:0,now,.015);
  filter.setAttribute('aria-valuetext',v===0?'Off':(v<0?'Low-pass ':'High-pass ')+Math.abs(filter.value)+'%');
 };
 filter.ondblclick=()=>setRange(filter,0);
 filter.oninput();
 // One 250 ms repeat. At 120 BPM this is an eighth note.
 const delay=ctx.createDelay(),wet=ctx.createGain(),mix=ctx.createGain();
 delay.delayTime.value=.25;
 wet.gain.value=0;
 output.connect(delay).connect(wet).connect(mix);
 output.connect(mix);
 echo.oninput=()=>wet.gain.setTargetAtTime(Number(echo.value)/100,ctx.currentTime,.015);
 echo.ondblclick=()=>setRange(echo,0);
 return mix;
}

courses.push({
 name:'Space for the lead',stage:'6 · EQ and effects',drill:true,effects:true,steps:[
  ['leadStart','Reset the practice pair, move the fader left and play Glass Arcade on A.','Start at low volume. Double-click any EQ or effect slider to reset it.'],
  ['echoOn','Raise ECHO on A halfway. Listen for a single repeat between kicks.','Use the screen slider. At 120 BPM, the 250 ms repeat falls halfway between beats.'],
  ['echoOff','Return ECHO to zero. Listen for the space between kicks.','Double-click ECHO on A. Leave headroom before layering another track.'],
  ['thinB','Turn B’s FILTER right to remove bass.','Turn clockwise from noon until the knob reaches about two o’clock.'],
  ['syncB','Enable Sync on B to match A.','Check that you loaded Velvet Line on B.'],
  ['playB','Play B on beat one.','Start on the first beat of a new phrase.'],
  ['middle','Centre the crossfader. Listen for the thinner sound on B.','Notice how A carries the low end.'],
  ['dipMid','Reduce A’s MID by at least 9 dB to make room for B.','Listen for a change in the lead melody. Avoid boosting both channels.'],
  ['lowA','Cut A’s LOW before restoring B’s bass.','Turn A’s LOW all the way left.'],
  ['openB','Return B’s FILTER to centre. Listen to the new bassline.','Double-click the slider or turn the knob to noon.'],
  ['right','Finish the blend fully on B.','Let B play alone before you reset A.'],
  ['restoreA','Restore A’s MID and LOW to centre while the fader stays right.','Reset both before the next blend.'],
  ['check','Could you hear the lead change without the bass doubling?','Replay a recording and compare it to a mix with flat EQ.']
 ]
});
