import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,restore,serialize} from '../../../src/game.ts';

test('restore rejects invalid nested records rather than loading a broken run',()=>{
 const invalid=[
  ['gear in the wrong slot',s=>{s.gear.weapon=s.gear.coat;}],
  ['oversized relic name',s=>{s.gear.weapon.name='x'.repeat(100);}],
  ['invalid relic rarity',s=>{s.gear.weapon.rarity=3;}],
  ['negative relic value',s=>{s.gear.weapon.value=-1;}],
  ['oversized pack',s=>{s.pack=Array.from({length:13},()=>s.gear.weapon);}],
  ['wrong room count',s=>{s.rooms.pop();}],
  ['malformed visited flag',s=>{s.rooms[0].visited=1;}],
  ['oversized enemy list',s=>{s.rooms[0].foes=Array(9).fill(s.rooms[0].foes[0]);}],
  ['invalid enemy position',s=>{s.rooms[0].foes[0].y=1000;}],
  ['invalid enemy health',s=>{s.rooms[0].foes[0].hp=-1;}],
  ['invalid hazard damage',s=>{s.rooms[0].dangers=[{x:1,y:1,radius:1,timer:0,damage:-1}];}],
  ['invalid hazard timer',s=>{s.rooms[0].dangers=[{x:1,y:1,radius:1,timer:101,damage:5}];}],
  ['invalid journal entry',s=>{s.journal=[1024];}]
 ];
 for(const [label,mutate] of invalid){
  const state=newGame(655);mutate(state);
  assert.equal(restore(serialize(state)),null,label);
 }
});
