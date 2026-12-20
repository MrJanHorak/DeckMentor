'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const say=s=>$('#msg').textContent=s;
const ctx=new AudioContext(), master=ctx.createGain(), stream=ctx.createMediaStreamDestination();
master.gain.value=.58;
master.connect(ctx.destination); master.connect(stream);
const names=['A','B'], cross=$('#cross'), menu=$('#course'), mode=$('#mode');
let tab=0, step=0, held=0, last=0, since=0, wasB=false, missed=false, recorder, starting=0;
const mixMap=setupTimeline($('audio'));
function log(text){
 const el=document.createElement(recorder?.state==='recording'?'button':'div'), t=Math.floor(ctx.currentTime-starting);
 el.textContent=(recorder?.state==='recording'?Math.floor(t/60)+'m '+t%60+'s   ':'')+text;
 if(recorder?.state==='recording'){
   el.style.cursor='pointer';
   el.onclick=()=>replayMoment(t);
 }
 $('#history').prepend(el);
}
function setRange(el,v){el.value=v;el.oninput()}
function mixer(){
 for (const [key,label,min,max,v] of [['high','HI',-24,24,0],['mid','MID',-24,24,0],['low','LOW',-30,30,0],['filter','FILTER',-100,100,0],['echo','ECHO',0,40,0],['gain','VOL',0,100,90]]){
  const input=i=>`<input type="range" aria-label="${names[i]} ${label}" id="${key}${i}" min="${min}" max="${max}" value="${v}">`;
  $('#knobs').insertAdjacentHTML('beforeend',`<div class="row">${input(0)}<small>${label}</small>${input(1)}</div>`);
 }
}
mixer();
class Deck{
 constructor(el,i){
  this.el=el;this.i=i;this.offset=0;this.rate=1;this.version=0;
  this.volume=ctx.createGain();this.volume.connect(master);
  this.input=ctx.createGain();
  let tail=this.input;
  for (const [key,type,hz] of [['low','lowshelf',240],['mid','peaking',1100],['high','highshelf',4800]]){
   const node=ctx.createBiquadFilter();node.type=type;node.frequency.value=hz;
   tail.connect(node);tail=node;
   const control=$('#'+key+i);
   control.oninput=()=>node.gain.setTargetAtTime(control.value>0?6*control.value/control.max:+control.value,ctx.currentTime,.015);
   control.ondblclick=()=>setRange(control,0);
  }
  tail=channelEffects(ctx,tail,$('#filter'+i),$('#echo'+i));
  this.postEQ=tail;tail.connect(this.volume);
  el.innerHTML=`<div class="deckhead"><b>${names[i]}</b><h3></h3><small class="tempo"></small></div>
   <canvas width="680" height="128" title="Click to seek"></canvas>
   <div hidden class="phrases"><div class="sectionStrip"></div><small class="sectionInfo"></small></div>
   <div class="disc" title="Use the nudge buttons to push or drag the beat"><span>0:00</span></div>
   <div class="row tempo"><small>−8%</small><input aria-label="Tempo ${names[i]}" type="range" min="-8" max="8" step=".01" value="0"><small>+8%</small></div>
   <div class="transport"><button class="cue">Cue</button><button class="play">▶︎ Play</button><button class="sync">Sync</button><button class="back">− Nudge</button><button class="loop">4 loop</button><button class="forward">+ Nudge</button></div>
   <div class="pads" role="group" aria-label="Hot cues and loops"></div>
   <details hidden class="gridPanel"><summary>Beat grid · 2 s zoom</summary>
   <canvas width="680" height="110" title="Pause and click a kick to centre it"></canvas>
   <output></output><div class="row"><button class="findBeat">Find beat 1</button><button class="markBeat">Set beat 1</button>
   <button data-move="-0.01">−10 ms</button><button data-move="0.01">+10 ms</button>
   <button class="clearBeat">Clear grid</button></div></details>`;
  this.find=s=>el.querySelector(s);
  this.drawGrid=setupGrid(this);
  this.drawPhrases=setupPhrases(this);
  this.slider=this.find('input');
  this.slider.oninput=()=>{this.unsync();this.speed(1+this.slider.value/100)};
  this.slider.ondblclick=()=>setRange(this.slider,0);
  this.find('.play').onclick=()=>this.play();
  this.find('.cue').onclick=()=>{this.pause();this.offset=0;this.loopOff()};
  this.find('.sync').onclick=()=>this.sync();
  this.find('.back').onclick=()=>this.seek(this.time()-.025);
  this.find('.forward').onclick=()=>this.seek(this.time()+.025);
  this.find('.loop').onclick=()=>{
   if(!this.buffer||!this.track.bpm)return say('Enter the track BPM for loops.');
   if(this.loop)return this.loopOff();
   const beat=60/this.track.bpm;
   const origin=this.track.anchor??0;
   const start=origin+Math.floor((this.time()-origin)/beat+1e-9)*beat;
   if(start<-.000001)return say('Move to the first grid beat before looping.');
   this.loop=Math.max(0,start)+4*beat;
   if(this.loop>this.buffer.duration){this.loop=0;return say('Move earlier in the track to loop four beats.')}
   this.find('.loop').classList.add('lit');this.applyLoop();
  };
  this.canvas=this.find('canvas');
  this.canvas.onclick=e=>{if(this.buffer)this.seek(e.offsetX/this.canvas.clientWidth*this.buffer.duration)};
  $('#gain'+i).oninput=()=>this.level();
 }
 get other(){return decks[1-this.i]}
 get bpm(){return this.track?.bpm*this.rate||0}
 get beats(){return (this.time()-(this.track?.anchor??0))*(this.track?.bpm||0)/60}
 time(){
  const raw=this.offset+(this.source?(ctx.currentTime-this.start)*this.rate:0);
  return this.loop && raw>=this.loop?this.loop-240/this.track.bpm+(raw-this.loop)%(240/this.track.bpm):raw;
 }
 level(){
  const mix=(+cross.value+100)*Math.PI/400;
  this.volume.gain.setTargetAtTime((this.i?Math.sin(mix):Math.cos(mix))*$('#gain'+this.i).value/100,ctx.currentTime,.01);
 }
 async load(id){
  if(this.source)return say('Pause deck '+names[this.i]+' before loading.');
  const token=++this.version, track=tracks[id];
  try{
   const bytes=track.file?await track.file.arrayBuffer():Uint8Array.from(atob(audioData[id]),c=>c.charCodeAt(0)).buffer;
   const buf=await ctx.decodeAudioData(bytes);
   if(token!==this.version||this.source)return;
   this.loopOff();this.unsync();this.other.unsync();this.offset=0;this.id=id;this.track=track;this.buffer=buf;
   this.find('h3').textContent=track.name;
   if(track.anchor>=buf.duration)track.anchor=null;
   loadPads(this);
   if(tab===4)say('Loaded '+track.name+' on '+names[this.i]+'. Check the faders before pressing Play.');
   setRange(this.slider,0);this.level();
   const data=buf.getChannelData(0), stride=Math.max(1,Math.floor(data.length/170));
   this.peaks=Array.from({length:170},(_,j)=>{
    let p=0;for(let k=0;k<stride;k+=5)p=Math.max(p,Math.abs(data[j*stride+k]||0));return p;
   });
   suggest();
  }catch{say('Cannot decode this file. Try a local WAV or MP3.')}
 }
 unsync(){this.lock=false;this.find('.sync').classList.remove('lit')}
 sync(){
  if(this.lock)return this.unsync();
  if(!this.other.bpm||!this.bpm)return say('Both tracks need a BPM before using Sync.');
  this.other.unsync();this.lock=true;
  this.find('.sync').classList.add('lit');
  this.speed(this.other.bpm/this.track.bpm);
  if(this.source)this.seek(this.aligned());
 }
 aligned(){
  let diff=(this.other.beats-this.beats)%1;
  diff-=Math.round(diff);
  if(this.time()+diff*60/this.track.bpm<0)diff++;
  return this.time()+diff*60/this.track.bpm;
 }
 speed(v){
  this.offset=this.time();this.start=ctx.currentTime;this.rate=v;
  if(this.source)this.source.playbackRate.value=v;
  if(this.other.lock && this.bpm)this.other.speed(this.bpm/this.other.track.bpm);
 }
 loopOff(){this.offset=this.time();this.start=ctx.currentTime;this.loop=0;this.applyLoop();this.find('.loop').classList.remove('lit')}
 applyLoop(){
  if(!this.source)return;
  this.source.loop=!!this.loop;
  if(this.loop){this.source.loopStart=this.loop-240/this.track.bpm;this.source.loopEnd=this.loop}
 }
 pause(){
  this.offset=this.time();
  if(this.source){this.source.onended=null;this.source.stop();this.source.disconnect();this.source=null}
  this.find('.play').classList.remove('lit');this.find('.play').textContent='▶︎ Play';
 }
 seek(t){
  const running=!!this.source;
  if(!this.buffer)return;
  this.pause();this.loopOff();this.offset=Math.max(0,Math.min(t,this.buffer.duration-.01));
  if(running)this.startAudio();
 }
 startAudio(){
  this.source=ctx.createBufferSource();this.source.buffer=this.buffer;this.source.connect(this.input);
  this.source.playbackRate.value=this.rate;this.applyLoop();this.start=ctx.currentTime;
  this.source.start(0,this.offset);
  this.source.onended=()=>{this.pause();this.offset=0};
  this.find('.play').classList.add('lit');this.find('.play').textContent='Ⅱ Pause';
 }
 play(){
  stopDemo();ctx.resume();
  if(!this.buffer)return say('Let the track finish loading.');
  if(this.source)return this.pause();
  if(this.lock && this.other.source)this.offset=this.aligned();
  if(this.i===1){
   this.onPhrase=launchOnPhrase(this.other,this);
   this.personalStart=personalLaunch(this.other,this);
  }
  this.startAudio();log(names[this.i]+' playing · '+this.track.name);
 }
 draw(){
  if(!this.buffer)return;
  this.drawGrid();
  const t=this.time(), pos=t/this.buffer.duration;
  this.drawPhrases(t);
  this.find('.disc').style.setProperty('--angle',t*180+'deg');
  this.find('.disc span').textContent=Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  this.find('small.tempo').textContent=this.bpm?this.bpm.toFixed(1)+' BPM':'Set BPM';
  const pen=this.canvas.getContext('2d'), color=this.i?'#ffa579':'#49e2c4';
  pen.clearRect(0,0,680,128);
  this.peaks.forEach((p,i)=>{pen.fillStyle=i/170<pos?'#435369':color;pen.fillRect(i*4,63-p*65,3,2+p*130)});
  pen.fillStyle='#ffffff70';if(this.id<6)for(let x=0;x<680;x+=170)pen.fillRect(x,0,2,128);
  this.track.pads.forEach((entry,i)=>{
   if(!entry)return;
   const x=680*entry.at/this.buffer.duration;
   pen.fillStyle='#ffdb97';pen.fillRect(x,0,2,128);
   pen.fillRect(Math.min(x,654),0,26,26);
   pen.fillStyle='#10151e';pen.font='bold 20px sans-serif';
   pen.fillText(i+1,Math.min(x,654)+7,20);
  });
  pen.fillStyle='white';pen.fillRect(pos*680,0,3,128);
 }
}
const decks=all('.deck').map((e,i)=>new Deck(e,i)),[a,b]=decks;
cross.oninput=()=>decks.forEach(d=>d.level());
cross.onchange=()=>log('Crossfader '+cross.value);
cross.ondblclick=()=>setRange(cross,0);
function reset(pair=[0,1]){
 decks.forEach((d,i)=>{
  d.pause();d.unsync();d.load(pair[i]);
  for (const key of ['low','mid','high','filter','echo','gain']) setRange($('#'+key+i),key==='gain'?90:0);
 });
 setRange(cross,0);restart();say('Pair reset. Start with the crossfader on A.');
}
$('#drillPair').onclick=()=>{
 if(a.source||b.source)return say('Pause both decks before loading the drill.');
 stopDemo();reset(courses[menu.value].pair);
 setRange(cross,-100);
};
$('#pair').onclick=()=>{stopDemo();reset()};
function suggest(){
 if(!a.bpm){$('#pick').textContent='';return}
 const candidate=tracks.filter(t=>t!==a.track && t.bpm).sort((x,y)=>Math.abs(x.bpm-a.bpm)-Math.abs(y.bpm-a.bpm))[0];
 $('#pick').textContent=candidate?'Near A · '+candidate.name+' ('+Math.abs(candidate.bpm-a.bpm).toFixed(1)+' BPM apart)':'';
}
function library(){
 const list=$('#tracks');list.replaceChildren();
 tracks.forEach((t,i)=>{
  const el=document.createElement('div');el.className='song';
  for(const text of [t.name,t.genre,t.bpm+' BPM',t.key,t.energy?'▰'.repeat(t.energy):'']){
    const span=document.createElement('span');span.textContent=text;el.append(span);
  }
  if(t.file)tempoControls(el,t);
  const buttons=document.createElement('div');buttons.className='row';
  decks.forEach((d,n)=>{const btn=document.createElement('button');btn.textContent='Load '+names[n];btn.onclick=()=>d.load(i);buttons.append(btn)});
  const add=document.createElement('button');
  add.textContent='+ Set';
  add.setAttribute('aria-label','Add '+t.name+' to set');
  add.onclick=()=>setPlanner.add(t);
  buttons.append(add);
  el.append(buttons);list.append(el);
 });
}
$('#files').onchange=e=>{for(const file of e.target.files)setPlanner.attach(file);library();setPlanner.render();e.target.value=''};
const steps=()=>courses[menu.value]?.steps||[], rule=()=>steps()[step]?.[0];
const targets={leadStart:'.deck .play',echoOn:'#echo0',echoOff:'#echo0',thinB:'#filter1',dipMid:'#mid0',openB:'#filter1',restoreA:'#mid0',localCue:'#cross',localLaunch:'.deck:last-child .play',localHold:'#cross',localFinish:'#cross',halfPulse:'#cross',pair:'#drillPair',launch:'.deck:last-child .play',cut:'.deck:last-child .play',left:'#cross',right:'#cross',middle:'#cross',playA:'.deck .play',playB:'.deck:last-child .play',lowA:'#low0',lowB:'#low1',bassB:'#low1',syncB:'.deck:last-child .sync',tempo:'.deck:last-child input',phrase:'.deck:last-child .play',loop:'.deck .loop',record:'#rec',stop:'#rec'};
function show(){
 const current=steps()[step], done=!current;
 $('#title').textContent=tab===4?'Party mode':tab===2?'Free mix':tab===3?'Review your mix':courses[menu.value]?.name;
 $('#drillPair').hidden=!courses[menu.value]?.pair;
 $('#example').hidden=!!(courses[menu.value]?.pair||courses[menu.value]?.personal);
 $('#stageName').textContent=courses[menu.value]?.stage||'';
 $('#step').textContent=done?'Complete':(step+1)+' / '+steps().length;
 $('#progress').value=step/steps().length;
 $('#action').textContent=done?'Lesson complete':rule()==='check'?'Listening check':'Try it now';
 const studioText={
 '2.1':'Put on wired headphones and enable Split cue. Press PFL B. The left ear hears the master, the right ear hears B.',
 '2.2':'Play B and listen for it in your right ear. Keep the crossfader left.',
 '2.3':'Can you hear A on the left and B on the right? Cue B and turn Split cue off before continuing.',
 '8.1':'Keep the blend audible without overloading the output for eight seconds.',
 '3.0':'The practice pair is ready. Move the crossfader all the way left to hear only deck A.',
 '3.2':'Slide B’s orange LOW control fully left. This makes space for the bass on A.',
 '3.7':'Double-click the orange LOW slider to return it to centre.',
 '9.2':'Listen to the repeat. Tap 4 loop to exit on beat one. In the native app, try a gentle filter sweep.'
 };
 $('#copy').textContent=done?'Try again with fewer visual cues, or move to the next exercise.':studioText[menu.value+'.'+step]||current[1];
 $('#hint').textContent=current?.[2]||'';$('#hint').hidden=true;
 $('#next').hidden=!done&&rule()!=='check';$('#next').textContent=done?(+menu.value+1<courses.length?'Next lesson':'View progress'):'Checked';
 $('#tip').hidden=done;$('#tip').textContent='Show hint';
 all('.target').forEach(el=>el.classList.remove('target'));
 if(tab<2 && mode.selectedIndex===0 && targets[rule()])$(targets[rule()]).classList.add('target');
 $('#feedback').textContent='';
}
function restart(){held=step=0;since=performance.now();missed=false;show()}
function advance(){
 if(!rule()){
  const next=+menu.value+1;
  if(next===courses.length){
   switchTo(3);
   $('#practice').open=true;
  }else{
   switchTo(courses[next].drill?1:0);
   menu.value=String(next);
   restart();
  }
  return;
 }
 step++;held=0;since=performance.now();missed=false;
 if(!rule()){
  log('Completed · '+courses[menu.value].name);
  practiceLog.finish(menu.value);
  menu.selectedOptions[0].textContent='✓ '+courses[menu.value].name;
 }
 show();
}
function switchTo(n){
 tab=n;
 all('nav button').forEach((el,i)=>el.classList.toggle('on',n===i));
 $('aside').hidden=n===2;$('main').classList.toggle('wide',n===2);
 partyView.toggle(n===4);
 mixMap.show(n===3);
 $('#pair').hidden=mode.hidden=n===4;
 document.body.classList.toggle('ear',n!==4 && mode.selectedIndex===2);
 $('#guide').hidden=n>=3;$('#review').hidden=n!==3;
 const count=$('#blends').childElementCount;
 $('#summary').textContent=recorder?.state==='recording'?'Stop recording to review your blends.':
  !$('#download').hidden?(count?count+' blend'+(count===1?'':'s')+' detected. Pause both decks to replay.':
  'No sustained blend detected. Try playing both tracks with the crossfader near centre.') :
  'Record a mix to revisit your transitions.';
 if(n===3){practiceLog.render();timingHistory.render()}
 if(n<2){
  if(mode.selectedIndex===3)mode.selectedIndex=0;
  menu.replaceChildren();
  courses.forEach((c,i)=>{
   if(!!c.drill!==!!n||i===0)return;
   menu.add(new Option((practiceLog.has(String(i))?'✓ ':'')+c.name,i));
  });
  if(!n)menu.value='3';
  restart();
 }else show();
}
all('nav button').forEach((el,i)=>el.onclick=()=>switchTo(i));
menu.onchange=restart;
mode.onchange=()=>{
 document.body.classList.toggle('ear',mode.selectedIndex===2);
 if(mode.selectedIndex===3)switchTo(2);else if(tab===2)switchTo(0);else show();
};
$('#tip').onclick=()=>{$('#hint').hidden=!$('#hint').hidden;$('#tip').textContent=$('#hint').hidden?'Show hint':'Hide hint'};
$('#retry').onclick=restart;$('#next').onclick=advance;
function judge(now){
 if(recorder?.state==='recording'){
  const elapsed=ctx.currentTime-starting;
  recordedBlends.sample(elapsed,a,b);
  mixMap.sample(elapsed,outputLevel());
 }
 updateTiming(now,tab<2 && mode.selectedIndex<2,a,b);
 const dt=Math.min(.12,(now-last)/1000);last=now;
 const both=a.source&&b.source,mid=Math.abs(cross.value)<12;
 const matched=both&&a.bpm&&b.bpm&&Math.abs(a.bpm-b.bpm)<=.25;
 const diff=a.beats-b.beats,phase=Math.abs(diff-Math.round(diff));
 const bar=Math.floor(a.beats/4)%8+1;
 $('#bars').textContent=mode.selectedIndex===2||a.id>=6?'Listen':a.source?'Bar '+bar+' · Beat '+(Math.floor(a.beats)%4+1):'Ready';
 if(tab<2&&rule()&&now-since>350){
  const lowA=+$('#low0').value,lowB=+$('#low1').value;
  const recording=recorder?.state==='recording';
  const tests={
    leadStart:a.source&&!b.source&&cross.value<-90,
    echoOn:a.source&&cross.value<-90&&+$('#echo0').value>=20,
    echoOff:a.source&&+$('#echo0').value===0,
    thinB:a.source&&+$('#filter1').value>=40,
    dipMid:both&&mid&&+$('#mid0').value<=-9,
    openB:both&&lowA<=-24&&Math.abs($('#filter1').value)<=3,
    restoreA:b.source&&cross.value>90&&Math.abs($('#mid0').value)<=2&&Math.abs(lowA)<=2,
    pflB:b.pfl,left:cross.value<-90,right:both&&cross.value>90,middle:both&&mid,playA:a.source,playB:both,
    syncB:a.source&&b.lock,lowA:both&&lowA<=-24,lowB:lowB<=-24,bassB:both&&Math.abs(lowB)<=2,
    both:both&&mid,manual:both&&!a.lock&&!b.lock,tempo:matched&&!a.lock&&!b.lock,
    loop:a.source&&a.loop,record:recording,stop:!recording};
  let feedback='';
  if(rule()==='clean'){
   const level=outputLevel();
   held=both&&mid&&level>.005&&level<.99?held+dt:0;
   feedback='Output check · '+held.toFixed(1)+' / 8 seconds';
   tests.clean=held>=8;
  }
  if(rule()==='count'){held=a.source?held+dt*a.bpm/60:0;tests.count=held>=8}
  if(rule()==='align'){
   const ok=!a.track?.file&&!b.track?.file;
   const usingSync=courses[menu.value].name==='Beatmatch by ear'&&(a.lock||b.lock);
   held=ok&&!usingSync&&matched&&phase<.09?held+dt:0;
   tests.align=held>=4;
   feedback=usingSync?'Release Sync to practise by ear.':ok?'Aligned for '+held.toFixed(1)+' / 4 seconds':'Reset the practice pair for timing checks.';
  }
  if(rule()==='phrase'){
   if(!b.source)missed=false;
   if(a.id>=6) feedback='Use an included track on A for phrase checks.';
   else if(both&&!wasB){tests.phrase=Math.abs(a.beats-32*Math.round(a.beats/32))<.42;missed=!tests.phrase}
   if(missed)feedback='Missed the boundary. Cue B and retry after bar 8.';
  }
  if(courses[menu.value].pair){
   const [result,tip]=checkHandoff(courses[menu.value].pair,dt);
   if(result!==null)tests[rule()]=result;
   feedback=tip;
  }
  if(courses[menu.value].personal){
   const [result,tip]=checkPersonal(dt);
   tests[rule()]=result;
   feedback=tip;
  }
  if(courses[menu.value].effects && (a.id!==0 || b.id!==1)){
   tests[rule()]=false;
   feedback='Use Reset pair to load Glass Arcade and Velvet Line.';
  }
  $('#feedback').textContent=feedback;
  if(tests[rule()])advance();
 }
 wasB=!!b.source;
}
function frame(now){partyView.update(now);decks.forEach(d=>d.draw());judge(now);requestAnimationFrame(frame)}
$('#rec').onclick=()=>{
 ctx.resume();
 stopDemo();if(!window.MediaRecorder)return say('Recording is unavailable. Try current Chrome or Edge.');
 if(recorder?.state==='recording'){
  $('#rec').disabled=true;
  recordedBlends.finish();
  mixMap.finish(ctx.currentTime-starting);
  recorder.stop();
  return;
 }
 if(!$('#download').hidden&&!confirm('Replace the recording in this tab? Save it first if needed.'))return;
 mixMap.reset();
 const chunks=[];
 recorder=new MediaRecorder(stream.stream);
 recorder.ondataavailable=e=>chunks.push(e.data);
 recorder.onstop=()=>{
  $('#rec').disabled=false;
  const link=$('#download'), player=$('audio');
  if(player.src)URL.revokeObjectURL(player.src);
  player.src=link.href=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType}));
  link.download='DeckMentor.'+(recorder.mimeType.includes('mp4')?'mp4':'webm');
  player.hidden=link.hidden=false;$('#rec').textContent='● Record';
  if(rule()==='stop'&&tab<2)advance();
  $('#history').parentElement.open=!$('#blends').childElementCount;
  switchTo(3);say('Save the recording before closing this tab. Pause both decks to replay a transition.');
 };
 $('audio').pause();$('audio').hidden=$('#download').hidden=true;
 $('#blends').replaceChildren();$('#history').replaceChildren();starting=ctx.currentTime;recorder.start();log('Recording started');$('#rec').textContent='■ Stop';
};
document.onkeydown=e=>{
 if(e.repeat||$('#explorer').open||e.target.matches('input,select,button,audio,summary'))return;
 if(['Space','Enter'].includes(e.code)){e.preventDefault();decks[+(e.code==='Enter')].play()}
};
library();setPlanner.render();switchTo(0);reset();requestAnimationFrame(frame);
