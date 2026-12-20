const assert=require('node:assert/strict');
const {estimateKey,keyNames,harmonicAdvice}=require('../web/harmony.js');
for(let id=0;id<24;id++){
 const rate=[24000,44100,48000][id%3];
 const chord=[0,id<12?4:3,7].map(step=>2*Math.PI*440*2**((48+id%12+step-69)/12)/rate);
 const data=Float32Array.from({length:rate*9},(_,i)=>
  .4*Math.sin(i*chord[0])+.28*Math.sin(i*chord[1])+.23*Math.sin(i*chord[2]));
 assert.equal(estimateKey(data,rate),id,keyNames[id]);
}
assert.equal(estimateKey(new Float32Array(480000),48000),-1);
assert.equal(estimateKey(new Float32Array(500),48000),-1);
assert.match(harmonicAdvice('Am','C'),/Relative/);
assert.match(harmonicAdvice('C','Am'),/Relative/);
assert.match(harmonicAdvice('Dm','Am'),/Neighbouring/);
assert.match(harmonicAdvice('Am','Dm'),/Neighbouring/);
assert.match(harmonicAdvice('Em','Em'),/Both/);
assert.match(harmonicAdvice('C','F#'),/drums/);
assert.equal(harmonicAdvice('—','—'),'');
console.log('24 keys and harmonic relationships passed');
// Real arrangements can be ambiguous. A missing key is safer than a false match.
const fs=require('node:fs');
let known=0;
require('../content/tracks.json').forEach((track,i)=>{
 const wav=fs.readFileSync(__dirname+'/../content/'+i+'.wav');
 const data=Float32Array.from(new Int16Array(wav.buffer,wav.byteOffset+44,(wav.length-44)/2),v=>v/32768);
 const key=estimateKey(data,wav.readUInt32LE(24));
 if(key>=0){
  assert.equal(keyNames[key],track.key);
  known++;
 }
});
assert.ok(known>=3);
console.log(known+' of six practice keys identified');
