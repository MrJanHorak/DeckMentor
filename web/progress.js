// The original completion list only recorded whether an exercise was finished.
// Keep those checkmarks, without inventing dates or totals for older sessions.
const practiceLog=(()=>{
 const key='deckmentor-practice-v1';
 const records=new Map();
 let temporary=false;
 try{
  const ids=JSON.parse(localStorage.getItem('dm-v1'));
  if(Array.isArray(ids))for(const id of ids){
   if(typeof id==='string' && courses[+id] && +id>0)records.set(id,{count:0});
  }
  const saved=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(saved))for(const entry of saved){
   if(entry && typeof entry.id==='string' && courses[+entry.id] && +entry.id>0 &&
      Number.isSafeInteger(entry.count) && entry.count>0 && Number.isFinite(entry.date) &&
      entry.date>0 && entry.date<=8640000000000000)records.set(entry.id,entry);
  }
 }catch{temporary=true}
 function finish(id){
  records.set(id,{id,count:(records.get(id)?.count||0)+1,date:Date.now()});
  try{
   localStorage.setItem(key,JSON.stringify([...records.values()].filter(r=>r.count)));
   localStorage.setItem('dm-v1',JSON.stringify([...records.keys()]));
  }catch{temporary=true}
 }
 function render(){
  const list=$('#practiceList');
  list.replaceChildren();
  const ids=courses.slice(1).map((_,i)=>String(i+1));
  const done=ids.filter(id=>records.has(id)).length;
  $('#practiceSummary').textContent='Practice log · '+done+' of '+ids.length+' complete';
  $('#storageNotice').hidden=!temporary;
  const pending=ids.find(id=>!records.has(id));
  let stage;
  for(const id of ids){
   const exercise=courses[id],record=records.get(id);
   if(stage!==exercise.stage){
    stage=exercise.stage;
    const group=ids.filter(i=>courses[i].stage===stage);
    const heading=document.createElement('h3');
    heading.textContent=stage+'   ·   '+group.filter(i=>records.has(i)).length+'/'+group.length;
    list.append(heading);
   }
   const button=document.createElement('button');
   const detail=document.createElement('small');
   button.textContent=(record?'✓ ':'')+exercise.name;
   detail.textContent=record?.count?record.count+' logged · '+new Date(record.date).toLocaleDateString():
    record?'Completed earlier':id===pending?'Try next':exercise.drill?'Practice':'Learn';
   button.append(detail);
   button.onclick=()=>{
    switchTo(exercise.drill?1:0);
    menu.value=id;
    restart();
   };
   list.append(button);
  }
 }
 return {has:id=>records.has(id),finish,render};
})();
