const assert=require('node:assert/strict');
const fs=require('node:fs');
const estimate=require('../web/tempo.js');
for(const rate of [24000,44100,48000]){
 for(const bpm of [85,104,118,120,128,170]){
  const audio=new Float32Array(rate*24);
  for(let start=rate*.37;start<audio.length;start+=rate*60/bpm){
   for(let i=0;i<rate*.04;i++)audio[Math.round(start)+i]=.6*Math.sin(2*Math.PI*i*105/rate)*Math.exp(-i*95/rate);
  }
  const result=estimate(audio,rate);
  assert.ok(Math.abs(result-bpm)<.3,rate+' Hz, expected '+bpm+' got '+result);
 }
}
assert.equal(estimate(new Float32Array(480000),48000),0);
assert.equal(estimate(new Float32Array(1000),48000),0);
const tracks=require('../content/tracks.json');
tracks.forEach((t,i)=>{
 const wav=fs.readFileSync(__dirname+'/../content/'+i+'.wav');
 const data=Float32Array.from(new Int16Array(wav.buffer,wav.byteOffset+44,(wav.length-44)/2),x=>x/32768);
 const bpm=estimate(data,wav.readUInt32LE(24));
 assert.ok(Math.abs(t.bpm-bpm)<.3,t.name+' measured '+bpm);
 console.log(t.name,t.bpm,bpm);
});
