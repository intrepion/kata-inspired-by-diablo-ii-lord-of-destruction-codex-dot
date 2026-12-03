import test from 'node:test';
import assert from 'node:assert/strict';
import {draw} from '../../../src/render.ts';
import * as game from '../../../src/game.ts';

test('field drawing communicates the gate, selection, and loot without labeling dead foes',()=>{
  const labels=[];
  const canvas={getContext(kind){
    assert.equal(kind,'2d');
    return new Proxy({}, {get:(o,k)=>o[k]??(
      k==='fillText' ? (label,x,y)=>{assert.ok(Number.isFinite(x)&&Number.isFinite(y));labels.push(label);} :
      String(k).startsWith('create') ? ()=>({addColorStop(){}}) : ()=>{}
    )});
  }};
  const s=game.newGame(42);
  draw(canvas,s,0);
  assert.ok(!labels.some(x=>/GATE|SURVEY/.test(x)));
  game.enter(s);
  const room=s.rooms[s.room],live=room.foes.find(f=>f.hp>0);
  draw(canvas,s,50,{enemyTarget:live.id});
  assert.ok(labels.includes('GATE SEALED'));
  assert.ok(labels.some(x=>x.startsWith('SURVEY')));
  const idLabel=labels.find(x=>x.includes(live.kind.toUpperCase())&&x.includes('/'));
  assert.ok(idLabel);
  live.hp=0;
  room.cleared=true;
  room.drops.push({x:live.x,y:live.y,relic:game.makeRelic(s,'weapon',2)});
  labels.length=0;
  draw(canvas,s,100,{enemyTarget:live.id});
  assert.ok(labels.some(x=>x.startsWith('EASTERN GATE')));
  assert.ok(labels.includes('WEAPON'));
  assert.ok(!labels.includes(idLabel));
});
