import test from 'node:test';
import assert from 'node:assert/strict';
import {restore} from '../../../src/game.ts';

test('invalid saves recover; entering, focus-loss pause, and manual save use the live UI',async()=>{
  const ids=new Map(),win=new Map(),doc=new Map();
  let stored, frame;
  class El {
    constructor(id){this.id=id;this.ids=[];this.style={};this.classList={toggle(){}};}
    set innerHTML(s){
      this.html=s;
      for(const id of this.ids)ids.delete(id);
      this.ids=[...s.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
      for(const id of this.ids)ids.set(id,new El(id));
    }
    get innerHTML(){return this.html;}
    addEventListener(){ }
    querySelectorAll(){return [];}
    focus(){document.activeElement=this;}
    getContext(){return new Proxy({}, {get:(o,k)=>o[k]??(
      String(k).startsWith('create')?()=>({addColorStop(){}}):()=>{}
    )});}
  }
  const root=new El('app'); ids.set('app',root);
  Object.assign(globalThis,{
    document:{getElementById:id=>ids.get(id)??null,querySelector:s=>ids.get(s.slice(1))??null,
      querySelectorAll:()=>[],addEventListener:(n,f)=>doc.set(n,f)},
    window:{addEventListener:(n,f)=>win.set(n,f)},
    localStorage:{getItem:()=>'{bad}',setItem:(_k,v)=>{stored=v;}},
    requestAnimationFrame:cb=>{frame=cb;return 1;},HTMLButtonElement:El,
  });
  const get=id=>{assert.ok(ids.has(id),id);return ids.get(id);};
  await import('../../../src/main.ts');
  assert.equal(restore(stored)?.mode,'town');
  get('enter').onclick();
  assert.equal(restore(stored)?.mode,'field');
  const before=restore(stored);
  const press=key=>({key,target:get('world'),preventDefault(){}});
  win.get('keydown')(press('ArrowRight'));
  frame(performance.now()+2200);
  assert.notEqual(restore(stored)?.x,before.x);
  win.get('keyup')(press('ArrowRight'));
  const beforeSpell=restore(stored);
  get('nova').onclick();
  win.get('pagehide')();
  const afterSpell=restore(stored);
  assert.ok(afterSpell.mana<beforeSpell.mana);
  get('nova').onclick();
  win.get('pagehide')();
  assert.equal(restore(stored).mana,afterSpell.mana);
  win.get('blur')();
  assert.match(get('modal').innerHTML,/Your adventure is paused/);
  assert.equal(document.activeElement,get('close-modal'));
  get('manual-save').onclick();
  assert.match(get('save-status').textContent,/Saved locally/);
  get('close-modal').onclick();
  assert.equal(get('modal').innerHTML,'');
  get('sound').onclick();
  assert.equal(get('sound').textContent,'Sound on');
  get('sound').onclick();
  assert.equal(get('sound').textContent,'Sound off');
  win.get('keydown')(press('i'));
  assert.match(get('modal').innerHTML,/Relic pack/);
  win.get('keydown')(press('Escape'));
  win.get('keydown')(press('k'));
  assert.match(get('modal').innerHTML,/Disciplines/);
  win.get('keydown')(press('Escape'));
  win.get('keydown')(press('Escape'));
  assert.match(get('modal').innerHTML,/Your adventure is paused/);
  win.get('keydown')(press('Escape'));
  assert.equal(document.activeElement,get('world'));
  get('help').onclick();
  assert.match(get('modal').innerHTML,/field guide/);
  win.get('keydown')(press('Escape'));
  assert.equal(get('modal').innerHTML,'');
  document.hidden=true;
  doc.get('visibilitychange')();
  assert.match(get('modal').innerHTML,/Your adventure is paused/);
});
