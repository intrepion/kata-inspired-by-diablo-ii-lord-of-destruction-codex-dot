import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,enter,tick} from '../../../src/game.ts';

test('boss and ranged attacks keep their telegraphed center after the keeper moves',()=>{
 for(const [kind,radius,center,warning] of [
  ['bell',135,{x:230,y:300},null],
  ['mire',95,{x:150,y:300},{x:270,y:210,radius:80}],
  ['king',115,{x:150,y:300},{x:150,y:300,radius:70}],
  ['scribe',48,{x:150,y:300},null],
  ['brute',75,{x:150,y:300},null],
  ['wraith',46,{x:150,y:300},null]
 ]){
  const s=newGame(321);enter(s);s.invulnerable=0;
  const room=s.rooms[0];
  const foe={...room.foes[0],kind,x:kind==='bell'?230:185,y:300,timer:0,windup:0};
  room.foes=[foe];room.dangers=[];
  tick(s,.01,{dx:0,dy:0});
  assert.ok(foe.windup>0,kind);
  assert.deepEqual({x:foe.tx,y:foe.ty},center,kind);
  if(warning)assert.ok(room.dangers.some(d=>d.x===warning.x&&d.y===warning.y&&d.radius===warning.radius));
  else assert.equal(room.dangers.length,0,kind);
  s.x=490;s.y=300;
  foe.windup=.02;
  tick(s,.02,{dx:0,dy:0});
  assert.ok(room.dangers.some(d=>d.x===center.x&&d.y===center.y&&d.radius===radius),kind);
  const hp=s.hp;
  tick(s,.05,{dx:0,dy:0});
  assert.equal(s.hp,hp,kind+' must miss after the keeper dodges');
  assert.ok(!room.dangers.some(d=>d.x===center.x&&d.y===center.y&&d.radius===radius),kind);
 }
});
