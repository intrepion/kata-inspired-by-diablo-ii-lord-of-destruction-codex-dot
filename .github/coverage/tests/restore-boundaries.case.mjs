import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,restore,serialize} from '../../../src/game.ts';

test('restore rejects invalid progression, flask limits, and chapter positions',()=>{
 const invalid={
  'fractional chamber':s=>{s.room=0.5;},
  'past last chamber':s=>{s.room=6;},
  'cycle zero':s=>{s.cycle=0;},
  'level zero':s=>{s.level=0;},
  'extra flask':s=>{s.flasks=4;},
  'extra ember':s=>{s.embers=4;},
  'off-map vertical position':s=>{s.y=1000;},
  'invalid rank':s=>{s.ranks.edge=6;}
 };
 for(const [name,mutate] of Object.entries(invalid)){
  const save=newGame(655);mutate(save);
  assert.equal(restore(serialize(save)),null,name);
 }
});

test('restore validates enemies, drops and hazards without discarding allowed running timers',()=>{
 const save=newGame(655), room=save.rooms[0], foe=room.foes[0];
 foe.timer=-2;foe.windup=-0.25;
 const restored=restore(serialize(save));
 assert.ok(restored);
 assert.equal(restored.rooms[0].foes[0].timer,0);
 assert.equal(restored.rooms[0].foes[0].windup,0);
 const badEffect={
  'enemy exceeds maximum health':s=>{const f=s.rooms[0].foes[0];f.hp=f.maxHp+1;},
  'enemy timer out of range':s=>{s.rooms[0].foes[0].timer=101;},
  'unseen tile index':s=>{s.rooms[0].seen=[96];},
  'invalid hazard':s=>{s.rooms[0].dangers.push({x:1,y:1,radius:501,timer:0,damage:2});},
  'invalid drop':s=>{s.rooms[0].drops.push({x:-1,y:1,relic:s.gear.weapon});}
 };
 for(const [name,mutate] of Object.entries(badEffect)){
  const sample=structuredClone(save);mutate(sample);
  assert.equal(restore(serialize(sample)),null,name);
 }
});
