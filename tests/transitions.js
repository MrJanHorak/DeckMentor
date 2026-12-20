const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const scope={};
for(const file of ['harmony','transitions'])
 vm.runInNewContext(fs.readFileSync(__dirname+'/../web/'+file+'.js','utf8'),scope);
const live={id:'live',bpm:120,key:'Am',energy:3};
const mix={id:'mix',bpm:119,key:'Dm',energy:3};
const lift={id:'lift',bpm:118,key:'C',energy:4};
const select=(items,target=3)=>scope.nextInSet(live,items,x=>x.available===false?null:x,target);
assert.equal(select([live,{...mix,available:false},{...lift,bpm:0}]),null);
assert.equal(select([lift,mix]).item,mix);
assert.equal(select([lift,mix],4).item,lift);
assert.equal(select([{...mix,key:'F#',bpm:120},mix]).item,mix);
assert.equal(select([mix,{...mix,id:'other'}]).item,mix);
assert.match(select([{...mix,bpm:60}]).advice,/Shared pulse/);
assert.match(select([mix]).advice,/\+0.8%/);
console.log('Party suggestions passed');
