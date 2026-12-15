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

test('combat telegraphs and major enemy sprites expose distinct canvas marks',()=>{
  const arcs=[], strokes=[], labels=[], fills=[];
  const context={
    arc(...args){arcs.push({radius:args[2],color:this.fillStyle});},
    stroke(){strokes.push(this.strokeStyle);},
    fill(){fills.push(this.fillStyle);},
    fillText(text){labels.push(text);},
  };
  const canvas={getContext(){return new Proxy(context,{
    get:(o,k)=>o[k]??(String(k).startsWith('create')?()=>({addColorStop(){}}):()=>{}),
  });}};
  const s=game.newGame(55);
  game.enter(s);
  const chamber=s.rooms[s.room], template=chamber.foes[0];
  chamber.dangers=[{x:s.x,y:s.y,radius:30,timer:1,damage:8}];
  chamber.foes=['bell','mire','king','brute','scribe','wraith'].map((kind,i)=>({
    ...template,kind,id:i+1,x:s.x+40+i*16,y:s.y+48,windup:0.4,tx:s.x,ty:s.y,
  }));
  s.attackCd=.4;
  s.novaCd=3.5;
  draw(canvas,s,50,{target:{x:s.x+80,y:s.y}});
  for (const foe of chamber.foes) {
    labels.length=0;
    draw(canvas,s,50,{enemyTarget:foe.id});
    assert.deepEqual(labels.filter(text=>text.startsWith(foe.kind.toUpperCase()+' · ')),[
      foe.kind.toUpperCase()+' · '+Math.ceil(foe.hp)+'/'+foe.maxHp,
    ]);
  }
  for (const color of ['#ff725d','#ed8464','#eac882','#efa968','#f4dea1'])
    assert.ok(strokes.includes(color),color);
  assert.ok(arcs.some(({radius})=>radius===56),'strike sweep');
  assert.ok(fills.includes('#d4b67b'),'king crown');
});
