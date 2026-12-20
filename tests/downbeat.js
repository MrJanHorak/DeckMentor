const assert=require('node:assert/strict');
const suggest=require('../web/downbeat.js');
for(const [sampleRate,bpm] of [[44100,127],[48000,85],[22050,170]]){
 const data=new Float32Array(sampleRate*20);
 const buffer={duration:20,sampleRate,getChannelData:()=>data};
 assert.equal(suggest(buffer,bpm),null);
 for(let beat=0;beat<24;beat++){
  const start=Math.round((.315+beat*60/bpm)*sampleRate);
  data.fill(.2,start,start+300);
 }
 assert.equal(suggest(buffer,bpm),null);
 for(let beat=2;beat<24;beat+=4){
  const start=Math.round((.315+beat*60/bpm)*sampleRate);
  data.fill(.8,start,start+300);
 }
 const at=suggest(buffer,bpm);
 assert.ok(Math.abs(at-(.315+120/bpm))<.01,String(at));
 assert.equal(suggest(buffer,0),null);
 assert.equal(suggest({...buffer,duration:2},bpm),null);
}
console.log('Downbeat preview checks passed');
