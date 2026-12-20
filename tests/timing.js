// Run with node tests/timing.js. Playback clocks are in beats since track start.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const scope = {document:{querySelector:()=>null}};
vm.runInNewContext(fs.readFileSync(__dirname+'/../web/timing.js','utf8'),scope);
const deck = (bpm,beats=0,file=false)=>({bpm,beats,track:{bpm,file}});
for (const [a,b,expected] of [
 [deck(120),deck(118),/Speed B up/],
 [deck(118),deck(120),/Slow B down/],
 [deck(85),deck(170),/Half-time/],
 [deck(120),deck(90),/Wide tempo/],
 [deck(120),deck(120,.2,true),/no verified/],
 [deck(120,.98),deck(120,1.01),/lined up/],
 [deck(120,1.2),deck(120,.97),/late.*\+ Nudge/],
 [deck(120,.99),deck(120,1.2),/early.*− Nudge/]
])assert.match(scope.timingAdvice(a,b).join(' '),expected);
console.log('8 timing checks passed');
const local=deck(120,1,true);
local.track.anchor=0;
assert.match(scope.timingAdvice(local,deck(120,1)).join(' '),/lined up/);
