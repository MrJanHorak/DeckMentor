// Optional split monitoring. The recorder remains connected to the stereo master.
const split=$('#split'), monitor=ctx.createChannelMerger(2);
master.connect(monitor,0,0);
decks.forEach((d,i)=>{
 d.head=ctx.createGain();d.head.gain.value=0;
 d.postEQ.connect(d.head);d.head.connect(monitor,0,1);
 const btn=$('#pfl'+i);
 btn.onclick=()=>{
  if(!split.checked)return say('Use wired headphones and enable Split cue to preview a deck in the right ear.');
  d.pfl=!d.pfl;
  btn.classList.toggle('lit',d.pfl);
  d.head.gain.setTargetAtTime(d.pfl?.32:0,ctx.currentTime,.01);
 };
});
split.onchange=()=>{
 if(split.checked){
  master.disconnect(ctx.destination);monitor.connect(ctx.destination);
  say('Wired headphones only. Left ear = audience. Right ear = decks marked PFL. Start quietly.');
 }else{
  monitor.disconnect(ctx.destination);master.connect(ctx.destination);
  for(const d of decks){d.pfl=false;d.head.gain.value=0;$('#pfl'+d.i).classList.remove('lit')}
  say('Stereo master restored.');
 }
};
const analyzer=ctx.createAnalyser(), samples=new Float32Array(2048);
master.connect(analyzer);
function outputLevel(){
 analyzer.getFloatTimeDomainData(samples);
 let peak=0;
 for(const v of samples)peak=Math.max(peak,Math.abs(v));
 return peak;
}
let demo=[], stopTimer;
function stopDemo(){
 clearTimeout(stopTimer);
 for(const node of demo){node.stop();node.disconnect()}
 demo=[];$('#example').textContent='Hear a blend';
}
$('#example').onclick=async()=>{
 if(demo.length){stopDemo();return say('Example stopped.')}
 if(a.source||b.source||recorder?.state==='recording')return say('Pause both decks and stop recording to listen to the example.');
 if(a.id!==0||b.id!==1)return say('Reset the practice pair for this example.');
 await ctx.resume();
 const start=ctx.currentTime+.06;
 for(const [i,d] of decks.entries()){
  const source=ctx.createBufferSource(), volume=ctx.createGain(), eq=ctx.createBiquadFilter();
  source.buffer=d.buffer;source.playbackRate.value=120/d.track.bpm;
  eq.type='lowshelf';eq.frequency.value=240;
  eq.gain.setValueAtTime(i?-30:0,start+3.9);
  eq.gain.linearRampToValueAtTime(i?0:-30,start+4.08);
  volume.gain.setValueAtTime(i?0:.5,start+1.8);
  volume.gain.linearRampToValueAtTime(.33,start+3.5);
  volume.gain.setValueAtTime(.33,start+4.5);
  volume.gain.linearRampToValueAtTime(i?.5:0,start+6);
  volume.gain.setValueAtTime(i?.5:0,start+7.8);volume.gain.linearRampToValueAtTime(0,start+8);
  source.connect(eq);eq.connect(volume);volume.connect(master);
  source.start(start,64*60/d.track.bpm);source.stop(start+8);demo.push(source);
 }
 $('#example').textContent='Stop example';
 say('Listen for A alone, then both tracks. At four seconds the bass changes hands. B finishes alone.');
 stopTimer=setTimeout(()=>{stopDemo();say('Try the same transition using the LOW sliders and crossfader.')},8200);
};
