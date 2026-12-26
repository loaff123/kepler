import {controls,random} from '../src/math.mjs';
import {acquire} from '../src/infer.mjs';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const manifest=JSON.parse(readFileSync('deps/seeds.json'));
const bins=g=>{
 const h=Array.from({length:5},()=>Array(controls.length).fill(0));
 for(const cfg of manifest){
  const r=g(cfg.policySeed);
  for(const row of h)row[acquire('random',null,[],r)]++;
 }
 const e=manifest.length/controls.length;
 for(const row of h){
  assert(!row.includes(0));assert(row.reduce((v,n)=>v+(n-e)**2/e,0)<45);
 }
 return h;
};
assert.throws(()=>bins(seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)+.5)/4294967296));
writeFileSync('experiments/random.json',JSON.stringify(bins(random)));
