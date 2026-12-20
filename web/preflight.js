// Report only what the browser can observe. The listener checks physical outputs.
const soundCheck=(()=>{
 const panel=$('#soundCheck');
 const boxes=Array.from(panel.querySelectorAll('input[type=checkbox]'));
 let route='',device='',plan='',last=-Infinity;
 function refresh(){
  if($('#party').hidden)return;
  const currentRoute=split.checked?'split':'stereo';
  const connected=!!midiAccess && [...midiAccess.inputs.values()].some(port=>
   port.state==='connected' && port.onmidimessage===midi);
  const currentDevice=connected?'DDJ-SB':'Screen';
  if(route!==currentRoute){
   $('#heardMaster').checked=false;
   $('#heardCue').checked=false;
   route=currentRoute;
  }
  if(device!==currentDevice){
   $('#testedControls').checked=false;
   device=currentDevice;
  }
  const items=setPlanner.entries();
  const missing=items.filter(item=>!setPlanner.resolve(item)).length;
  const currentPlan=JSON.stringify(items.map(item=>item.id));
  if(plan!==currentPlan){
   $('#checkedSet').checked=false;
   plan=currentPlan;
  }
  const warnings=[];
  if(!items.length)warnings.push('Add a track with + Set.');
  if(missing)warnings.push('Reselect '+missing+' missing '+(missing===1?'file':'files')+' with Add music.');
  if(split.checked)warnings.push('Headphones only. Turn Split cue off before using speakers.');
  if(ctx.state!=='running')warnings.push('Play a deck at low volume to start audio.');
  $('#signalRoute').textContent=(split.checked?'Split cue':'Stereo')+' · '+currentDevice+' · '+ctx.state;
  $('#checkWarnings').textContent=warnings.join(' ');
  $('#checkControlsLabel').textContent=connected?'I checked MIDI in Control guide and matched the faders.':'I tested the on-screen controls or connected my DDJ-SB.';
  $('#heardCue').parentElement.hidden=!split.checked;
  const active=boxes.filter(box=>!box.parentElement.hidden);
  const count=active.filter(box=>box.checked).length;
  $('#checkTitle').textContent='Sound check · '+count+'/'+active.length+(warnings.length?' · Check setup':'');
 }
 function tick(now){
  if($('#party').hidden || now-last<500)return;
  last=now;
  refresh();
 }
 panel.onchange=refresh;
 panel.ontoggle=refresh;
 $('#checkAgain').onclick=()=>{boxes.forEach(box=>box.checked=false);refresh()};
 return {tick,refresh};
})();
