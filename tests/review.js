const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const scope={};
vm.runInNewContext(fs.readFileSync(__dirname+'/../web/review.js','utf8'),scope);
const deck=()=>({source:true,volume:{gain:{value:1}},bpm:120,beats:1,track:{}});
const a=deck(),b=deck(),results=[];
const tracker=scope.blendTracker(result=>results.push(result));
let t=0;
function run(n){
 for(let i=0;i<n;i++)tracker.sample((t++)/10,a,b);
 tracker.finish();
}
b.volume.gain.value=0;
run(20);
b.volume.gain.value=1;
run(4);
assert.equal(results.length,0);
function check(title){
 run(12);
 assert.equal(scope.blendTip(results.at(-1))[0],title);
}
check('Beats together');
b.beats=.98; a.beats=.01;
check('Beats together');
b.beats=.7;
check('Check timing');
b.bpm=118;
check('Check tempo');
b.bpm=60;
check('Shared pulse');
b.bpm=85;
check('Tempo change');
b.track.file=true;
check('Listen by ear');
for(let i=0;i<12;i++)tracker.sample(30+i/10,a,b);
tracker.sample(41,a,b);
tracker.finish();
assert.equal(results.length,8);
assert.ok(results.at(-1).duration<1.2);
console.log('Review checks passed');
const blend={duration:10,aligned:7,drift:2,offset:1,assisted:false};
assert.equal(scope.timingScore(blend).aligned,70);
assert.equal(scope.timingScore({...blend,duration:1.9}),null);
for(const type of ['unverified','shared','wide'])assert.equal(scope.timingScore({...blend,[type]:1}),null);
assert.equal(scope.recommendation([scope.timingScore(blend)])[0],'Beatmatch by ear');
assert.equal(scope.recommendation([{aligned:70,drift:0,offset:30}])[0],'Recover a mix');
assert.equal(scope.recommendation([{aligned:95,assisted:false}])[0],'Phrase launch');
assert.equal(scope.recommendation([{aligned:95,assisted:true}])[0],'Beatmatch by ear');
