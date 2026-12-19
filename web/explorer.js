// The explorer is deliberately separate from the signal path.
const topics={
 Browse:['Browse & load','Turn the centre encoder to select a track. Check which deck is idle before loading it. In this edition, click Load A or Load B in the library.'],
 FX:['Effects','The three buttons enable effects. The level knob blends them in. In the native mixer, try a short echo at the end of a phrase and close the effect before the next vocal.'],
 Tempo:['Tempo slider','Change playback speed to stop two beats drifting apart. The centre is the original tempo. Use a small correction, then listen for eight beats.'],
 Jog:['Jog wheel','Nudge the rim to correct a small timing offset. The top surface can scratch in vinyl mode. In the practice studio the Nudge buttons move the playhead by 25 milliseconds.'],
 Pads:['Performance pads','The upper row changes function with Hot Cue, Auto Loop, Manual Loop and Sampler. In Hot Cue mode press a pad to save the first kick or an active four-beat loop. Press again to recall. Shift + pad clears it.'],
 Play:['Play / pause','Start a track on the first beat of a phrase. Press again to pause at the current position.'],
 Cue:['Transport cue','Return to your starting point. On the studio decks here Cue returns to the beginning. Headphone cue is a separate button.'],
 Sync:['Sync','Match tempo and beat timing to the other deck. Listen for the first beat of the phrase yourself. Press again to release sync.'],
 Shift:['Shift','Hold this to use secondary controls. In the original Mixxx DDJ-SB mapping, Shift + Filter adjusts gain.'],
 High:['High EQ','Controls brightness and hi-hats. Return to 12 o’clock for neutral.'],
 Mid:['Mid EQ','Controls the body of vocals and instruments. Avoid layering two lead vocals.'],
 Low:['Low EQ','Controls the bass and kick. Bring in B with Low down, cut A’s bass and restore B’s Low to centre.'],
 Filter:['Filter','Turn left from centre to soften the highs, right to remove bass. Centre it after the transition.'],
 PFL:['Headphone cue','Preview a channel before raising its fader. Use the native mixer with separate stereo outputs to hear this independently.'],
 Level:['Channel fader','Controls how much of this channel reaches the mix. Start low and increase slowly. Watch the output meters.'],
 Fade:['Crossfader','Left sends A to the audience. Centre blends A and B. Right sends B. Filter Fade on the hardware can also change frequencies during the blend.'],
 Main:['Master and headphones','Physical output knobs act directly on the DDJ-SB sound card. Start low and raise slowly. The app cannot confirm how loud they are.']
};
const panel=$('#explorer'),chart=panel.querySelector('svg');
function part(x,y,w,h,key,title=key,round=5){
 const g=document.createElementNS('http://www.w3.org/2000/svg','g');
 g.setAttribute('transform',`translate(${x} ${y})`);g.setAttribute('role','button');g.setAttribute('tabindex','0');
 g.setAttribute('aria-label',topics[key][0]);g.dataset.key=key;
 g.innerHTML=`<rect width="${w}" height="${h}" rx="${round}"/><text x="${w/2}" y="${h/2+4}" text-anchor="middle">${title}</text>`;
 g.onclick=()=>{
  chart.querySelectorAll('.selected').forEach(el=>el.classList.remove('selected'));
  g.classList.add('selected');$('#topic').textContent=topics[key][0];$('#explain').textContent=topics[key][1];
 };
 g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();g.onclick()}};
 chart.append(g);
}
for(const x of [12,492]){
 part(x,12,216,31,'FX','FX   1      2      3       LEVEL');
 part(x,58,46,125,'Tempo','± %');
 part(x+59,49,150,150,'Jog','JOG',75);
 part(x,208,216,32,'Pads','HOT CUE    LOOP    SAMPLER');
 ['Play','Cue','Sync','Shift'].forEach((k,i)=>part(x+i*55,249,50,40,k));
}
part(248,12,224,31,'Browse');
for(const x of [259,411]){
 ['High','Mid','Low','Filter'].forEach((k,i)=>part(x,48+39*i,42,35,k,k,17));
 part(x,205,42,47,'Level','VOL');
}
part(320,52,74,55,'Main','MAIN');
part(320,116,74,48,'PFL','CUE');
part(320,174,74,78,'Fade','F. FADE');
part(254,263,208,27,'Fade','A   ━━━━━●━━━━━   B');
$('#explore').onclick=()=>{chart.querySelector('g').onclick();panel.showModal()};
$('#close').onclick=()=>panel.close();
