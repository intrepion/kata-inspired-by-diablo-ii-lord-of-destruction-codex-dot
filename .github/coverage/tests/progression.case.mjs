import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,restore,serialize} from '../../../src/game.ts';

test('smith purchase, equipment swap, salvage and point spending persist through the live UI',async()=>{
  const ids=new Map(),win=new Map(),doc=new Map();
  const initial=newGame(420);
  initial.gold=35;
  initial.points=1;
  initial.level=2;
  initial.attributes.unspent=1;
  initial.attributes.ranks.might=4;
  let stored=serialize(initial), frame;
  const buttons=new Map();
  class El {
    constructor(id){this.id=id;this.ids=[];this.style={};this.classList={toggle(){}};}
    set innerHTML(s){
      this.html=s;
      if(this.id==='modal') {
        buttons.clear();
        for(const [, attrs] of s.matchAll(/<button\b([^>]*)>/g)) {
          const m=attrs.match(/\bdata-(equip|salvage|learn|attribute)="([^"]+)"/);
          if(!m) continue;
          const [,kind,value]=m;
          const button=new El(kind+':'+value);
          button.dataset={[kind]:value};
          button.disabled=/\bdisabled\b/.test(attrs);
          if(!buttons.has(kind)) buttons.set(kind,[]);
          buttons.get(kind).push(button);
        }
      }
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
      querySelectorAll:s=>buttons.get(/^\[data-(.*)\]$/.exec(s)?.[1])??[],addEventListener:(n,f)=>doc.set(n,f)},
    window:{addEventListener:(n,f)=>win.set(n,f)},
    localStorage:{getItem:()=>stored,setItem:(_k,v)=>{stored=v;}},
    requestAnimationFrame:cb=>{frame=cb;return 1;},HTMLButtonElement:El,
  });
  const get=id=>{assert.ok(ids.has(id),id);return ids.get(id);};
  const data=(kind,value)=>{
    const b=buttons.get(kind)?.find(x=>x.dataset[kind]===String(value));
    assert.ok(b,kind+':'+value);
    return b;
  };
  const click=b=>{assert.ok(!b.disabled);assert.equal(typeof b.onclick,'function');b.onclick();};
  assert.equal(restore(stored)?.gold,35);
  await import('../../../src/main.ts');
  click(get('shop'));
  assert.match(get('shop-note').textContent,/new relic/i);
  let state=restore(stored);
  assert.equal(state.gold,0);
  assert.equal(state.pack.length,1);
  const [bought]=state.pack;
  const trade=state.gear[bought.slot];
  click(get('shop'));
  assert.match(get('shop-note').textContent,/More gold/);
  assert.deepEqual(restore(stored).pack,[bought]);
  click(get('relics'));
  click(data('equip',bought.id));
  state=restore(stored);
  assert.deepEqual(state.gear[bought.slot],bought);
  assert.deepEqual(state.pack,[trade]);
  click(data('salvage',trade.id));
  state=restore(stored);
  assert.equal(state.gold,trade.value);
  assert.deepEqual(state.pack,[]);
  assert.match(get('modal').innerHTML,/pack is empty/i);
  click(get('close-modal'));
  click(get('skills'));
  click(data('learn','cinder'));
  state=restore(stored);
  assert.equal(state.points,0);
  assert.equal(state.ranks.cinder,1);
  assert.ok(data('learn','edge').disabled);
  click(data('attribute','focus'));
  state=restore(stored);
  assert.equal(state.attributes.unspent,0);
  assert.equal(state.attributes.ranks.focus,1);
  assert.ok(data('attribute','vitality').disabled);
});
