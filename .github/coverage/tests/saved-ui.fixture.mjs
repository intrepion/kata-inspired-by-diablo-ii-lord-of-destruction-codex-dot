import assert from 'node:assert/strict';
import {restore,serialize} from '../../../src/game.ts';

export function seedUi(initial,{storageBlocked=false}={}){
  const ids=new Map(),win=new Map(),doc=new Map();
  let stored=serialize(initial);
  const buttons=new Map();
  let frame;
  const moves=[];
  class El {
    constructor(id){this.id=id;this.ids=[];this.events=new Map();this.style={};this.classList={toggle(){}};}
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
    addEventListener(name,cb){this.events.set(name,cb);}
    setPointerCapture(id){this.captured=id;}
    getBoundingClientRect(){return {left:0,top:0,width:960,height:600};}
    querySelectorAll(selector){
      return this.id==='modal'&&selector==='button:not(:disabled)'
        ? this.ids.filter(id=>['close-modal','manual-save'].includes(id)).map(id=>ids.get(id))
        : [];
    }
    focus(){document.activeElement=this;}
    getContext(){return new Proxy({}, {get:(o,k)=>o[k]??(
      String(k).startsWith('create')?()=>({addColorStop(){}}):()=>{}
    )});}
  }
  for(const move of ['w','d']) {const el=new El(move);el.dataset={move};moves.push(el);}
  const root=new El('app'); ids.set('app',root);
  Object.assign(globalThis,{
    document:{getElementById:id=>ids.get(id)??null,querySelector:s=>ids.get(s.slice(1))??null,
      querySelectorAll:s=>s==='[data-move]'?moves:buttons.get(/^\[data-(.*)\]$/.exec(s)?.[1])??[],addEventListener:(n,f)=>doc.set(n,f)},
    window:{addEventListener:(n,f)=>win.set(n,f)},
    localStorage:{getItem:()=>{if(storageBlocked)throw Error('Storage blocked');return stored;},setItem:(_k,v)=>{if(storageBlocked)throw Error('Storage blocked');stored=v;}},
    requestAnimationFrame:cb=>{frame=cb;return 1;},HTMLButtonElement:El,
  });
  const get=id=>{assert.ok(ids.has(id),id);return ids.get(id);};
  const data=(kind,value)=>{
    const b=buttons.get(kind)?.find(x=>x.dataset[kind]===String(value));
    assert.ok(b,kind+':'+value);
    return b;
  };
  const click=b=>{assert.ok(!b.disabled);assert.equal(typeof b.onclick,'function');b.onclick();};
  assert.deepEqual(restore(stored),initial);
  return {get,data,click,state:()=>restore(stored),event:(n,e)=>win.get(n)(e),
    documentEvent:(n,e)=>doc.get(n)(e),pointer:(id,n,e)=>get(id).events.get(n)(e),moves,frame:t=>frame(t)};
}
