// Save references only. Browser access to the actual local files lasts one session.
const setPlanner = (() => {
 const key = 'deckmentor-set-v1';
 const list = document.querySelector('#setlist');
 const notice = document.querySelector('#setNotice');
 const panel = document.querySelector('#planner');
 const toggle = document.querySelector('#toggleSet');
 const fileKey = file => JSON.stringify([file.name,file.size,file.lastModified]);
 const identity = track => track.file ? fileKey(track.file) : 'practice:'+track.name;
 const resolve = item => tracks.find(t => identity(t)===item.id);
 let items = [];
 let unavailable = false;
 try {
  const saved = JSON.parse(localStorage.getItem(key) || '[]');
  if(Array.isArray(saved)) items=saved.filter(x=>x && typeof x.id==='string' &&
   typeof x.name==='string' && Number.isInteger(x.energy) && x.energy>=1 && x.energy<=5 &&
   Number.isFinite(x.bpm) && x.bpm>=0 && x.bpm<=250);
 } catch { unavailable=true; }

 function save(){
  try {localStorage.setItem(key,JSON.stringify(items));unavailable=false}
  catch {unavailable=true}
 }
 function button(text, description, action, disabled=false){
  const btn=document.createElement('button');
  btn.textContent=text;
  btn.title=description;
  btn.setAttribute('aria-label',description);
  btn.onclick=action;
  btn.disabled=disabled;
  return btn;
 }
 function move(index,delta){
  const next=index+delta;
  if(next<0||next>=items.length)return;
  [items[index],items[next]]=[items[next],items[index]];
  render(true);
  list.children[next].focus();
 }
 function render(changed=false){
  if(changed)save();
  if(!document.querySelector("#party").hidden)partyView.refresh();
  toggle.textContent='My set · '+items.length;
  toggle.setAttribute('aria-expanded',String(!panel.hidden));
  list.replaceChildren();
  let missing=0;
  const curve=document.querySelector('#energyCurve');
  curve.replaceChildren();
  items.forEach((item,i)=>{
   const track=resolve(item);
   if(!track)missing++;
   const bar=document.createElement('span');
   bar.style.height=(item.energy*20)+'%';
   bar.title=item.name+' · '+item.energy+'/5';
   curve.append(bar);
   const row=document.createElement('li');
   row.tabIndex=-1;
   const title=document.createElement('div');
   title.className='setName';
   title.textContent=(i+1)+'. '+item.name;
   const detail=document.createElement('small');
   detail.textContent=track ? (track.bpm?track.bpm+' BPM':'Set BPM in library')+
    (track.key?' · '+track.key:'') : 'Reselect this file with Add music';
   title.append(detail);
   const energy=document.createElement('select');
   energy.setAttribute('aria-label','Energy for '+item.name);
   ['1 · Warm-up','2 · Easy','3 · Steady','4 · Lift','5 · Peak'].forEach((label,n)=>
    energy.add(new Option(label,n+1,false,item.energy===n+1)));
   energy.onchange=()=>{item.energy=Number(energy.value);render(true);list.children[i].querySelector('select').focus()};
   const actions=document.createElement('div');
   actions.className='row';
   actions.append(button('↑','Move '+item.name+' up',()=>move(i,-1),i===0),
    button('↓','Move '+item.name+' down',()=>move(i,1),i===items.length-1));
   decks.forEach((deck,d)=>actions.append(button('Load '+names[d],'Load '+item.name+' on '+names[d],
    ()=>deck.load(tracks.indexOf(track)),!track)));
   actions.append(button('×','Remove '+item.name,()=>{items.splice(i,1);render(true)}));
   if(i>0){
    const prev=items[i-1];
    const hint=document.createElement('p');
    hint.className='transition';
    hint.textContent=transitionAdvice({...prev,key:resolve(prev)?.key??prev.key},{...item,key:track?.key??item.key});
    row.append(hint);
   }
   row.append(title,energy,actions);
   list.append(row);
  });
  notice.textContent=[
   items.length?'Energy runs from 1 (warm-up) to 5 (peak).':'Choose + Set beside a song to start planning.',
   missing?'Reselect missing files below to enable loading.':'',
   unavailable?'Storage unavailable. Changes last for this tab only.':'Saved in this browser when storage is available.'
  ].filter(Boolean).join(' ');
 }
 function add(track){
  items.push({id:identity(track),name:track.name,bpm:track.bpm,key:track.key,manualKey:track.manualKey,energy:track.energy||3});
  panel.hidden=false;
  render(true);
 }
 function update(track){
  for(const item of items)if(item.id===identity(track))Object.assign(item,{bpm:track.bpm,key:track.key,manualKey:track.manualKey});
  render(true);
 }
 function attach(file){
  const id=fileKey(file);
  if(tracks.some(t=>identity(t)===id))return;
  const saved=items.find(item=>item.id===id);
  const track={file,name:file.name,genre:'Local',bpm:saved?.bpm||0,key:keyNames.includes(saved?.key)?saved.key:'',manualKey:saved?.manualKey===true};
  restoreGrid(track);
  tracks.push(track);
 }
 toggle.onclick=()=>{panel.hidden=!panel.hidden;render()};
 return {add,update,attach,render,identity,resolve,entries:()=>items.slice()};
})();
