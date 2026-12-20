// The grid supplies the boundaries. Measure signal energy within each section
// independently, so a level change never moves the user's beat markers.
function phraseSections(buffer,track){
 const anchor=track.file?track.anchor:0;
 if(!Number.isFinite(anchor)||!(track.bpm>=40 && track.bpm<=250))return [];
 const period=32*60/track.bpm;
 const sections=[];
 const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
 // Aim for 2,000 samples a second, capped for long mixes.
 const stride=Math.max(1,Math.floor(buffer.sampleRate/2000),Math.ceil(buffer.length/800000));
 let peak=0;
 for(let n=0;anchor+n*period<buffer.duration-.01;n++){
  const start=anchor+n*period,end=Math.min(buffer.duration,start+period);
  const first=Math.floor(start*buffer.sampleRate),limit=Math.floor(end*buffer.sampleRate);
  let energy=0,count=0;
  for(const data of channels){
   for(let i=first;i<limit;i+=stride){energy+=data[i]**2;count++}
  }
  const rms=Math.sqrt(energy/Math.max(1,count));
  const prev=sections.at(-1);
  const change=prev?20*Math.log10((rms+.0001)/(prev.rms+.0001)):0;
  peak=Math.max(peak,rms);
  sections.push({start,end,rms,change,partial:end-start<period-.01});
 }
 for(const section of sections)section.level=peak?section.rms/peak:0;
 return sections;
}

function setupPhrases(deck){
 const container=deck.find('.phrases'), strip=deck.find('.sectionStrip'), info=deck.find('.sectionInfo');
 let track,anchor,bpm,sections=[],lastLabel;
 return time=>{
  if(track!==deck.track || anchor!==deck.track.anchor || bpm!==deck.track.bpm){
   track=deck.track;anchor=track.anchor;bpm=track.bpm;
   sections=phraseSections(deck.buffer,track);
   container.hidden=!sections.length;
   strip.replaceChildren();
   lastLabel=null;
   sections.forEach((s,i)=>{
    const button=document.createElement('button');
    const delta=s.change>=3?'louder':s.change<=-3?'quieter':'similar level';
    const text='Deck '+names[deck.i]+' · Section '+(i+1)+' · '+s.start.toFixed(2)+' s'+
     (i?' · '+delta:'')+(s.partial?' · partial':'');
    button.setAttribute('aria-label',text);
    button.title=text+' · Click while paused to cue';
    button.style.setProperty('--level',Math.round(100*s.level)+'%');
    button.style.flexGrow=s.end-s.start;
    button.onclick=()=>{
     if(deck.source)return say('Pause deck '+names[deck.i]+' before jumping to a phrase.');
     deck.seek(s.start);
    };
    strip.append(button);
   });
  }
  if(!sections.length)return;
  const beats=(time-(anchor??0))*bpm/60;
  const index=Math.floor((beats+1e-7)/32),section=sections[index];
  let label='Before the marked downbeat';
  if(section){
   const remaining=32-Math.floor(beats+1e-7)%32;
   label='Section '+(index+1)+' / '+sections.length+' · '+
    (index===sections.length-1?'Last section':remaining+' beats to next')+
    (section.change>=3?' · Louder':section.change<=-3?' · Quieter':'');
  }
  if(lastLabel===label)return;
  lastLabel=label;
  info.textContent=label;
  Array.from(strip.children).forEach((button,i)=>button.classList.toggle('here',index===i));
 };
}
if(typeof module!=='undefined')module.exports=phraseSections;
