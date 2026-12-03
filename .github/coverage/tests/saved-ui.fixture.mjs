import assert from 'node:assert/strict';
import {restore,serialize} from '../../../src/game.ts';

export function seedUi(initial){
  const ids=new Map(),win=new Map(),doc=new Map();
  let stored=serialize(initial);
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
    requestAnimationFrame:()=>1,HTMLButtonElement:El,
  });
  const get=id=>{assert.ok(ids.has(id),id);return ids.get(id);};
  const data=(kind,value)=>{
    const b=buttons.get(kind)?.find(x=>x.dataset[kind]===String(value));
    assert.ok(b,kind+':'+value);
    return b;
  };
  const click=b=>{assert.ok(!b.disabled);assert.equal(typeof b.onclick,'function');b.onclick();};
  assert.deepEqual(restore(stored),initial);
  return {get,data,click,state:()=>restore(stored)};
}
