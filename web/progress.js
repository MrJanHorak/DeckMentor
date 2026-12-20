// The original completion list only recorded whether an exercise was finished.
// Keep those checkmarks, without inventing dates or totals for older sessions.
const practiceLog=(()=>{
 const key='deckmentor-practice-v1';
 const records=new Map();
 let temporary=false;
 const weekKey='deckmentor-week-v1',goal=document.querySelector('#weeklyGoal');
 for(let day=1;day<=7;day++)goal.add(new Option(day,day));
 goal.value='3';
 const days=new Set();
 // Use local calendar dates so daylight saving changes don't shift the week.
 function dayKey(date){
  return date.getFullYear()*10000+(date.getMonth()+1)*100+date.getDate();
 }
 function updateWeek(save){
  const now=new Date(),today=dayKey(now);
  now.setDate(now.getDate()-(now.getDay()+6)%7);
  const monday=dayKey(now);
  for(const day of days)if(day<monday||day>today)days.delete(day);
  $('#weekCount').textContent=days.size+' / '+goal.value+' since Monday'+
    (days.size>=+goal.value?' · Goal met':'');
  if(save)try{
   localStorage.setItem(weekKey,JSON.stringify({goal:+goal.value,days:[...days]}));
  }catch{temporary=true}
  $('#storageNotice').hidden=!temporary;
 }
 goal.onchange=()=>updateWeek(true);
 try{
  const week=JSON.parse(localStorage.getItem(weekKey));
  if(Number.isInteger(week?.goal)&&week.goal>=1&&week.goal<=7)goal.value=String(week.goal);
  if(Array.isArray(week?.days))for(const day of week.days)if(Number.isInteger(day))days.add(day);
 }catch{temporary=true}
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
 for(const record of records.values())if(record.date)days.add(dayKey(new Date(record.date)));
 function finish(id){
  days.add(dayKey(new Date()));
  updateWeek(true);
  records.set(id,{id,count:(records.get(id)?.count||0)+1,date:Date.now()});
  try{
   localStorage.setItem(key,JSON.stringify([...records.values()].filter(r=>r.count)));
   localStorage.setItem('dm-v1',JSON.stringify([...records.keys()]));
  }catch{temporary=true}
 }
 function render(){
  updateWeek(false);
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
