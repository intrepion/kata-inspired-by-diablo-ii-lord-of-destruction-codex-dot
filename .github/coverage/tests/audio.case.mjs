import test from 'node:test';
import assert from 'node:assert/strict';
import {setSound,sound} from '../../../src/audio.ts';

test('sound is optional, mute prevents new cues, and loot uses a rising tone',()=>{
  sound('hurt');
  const calls=[];
  let instances=0;
  globalThis.AudioContext=class {
    constructor(){instances++;this.currentTime=3;this.destination={};}
    resume(){calls.push('resume');}
    suspend(){calls.push('suspend');}
    createGain(){return {connect:()=>{},gain:{setValueAtTime:()=>{},exponentialRampToValueAtTime:()=>{}}};}
    createOscillator(){
      const osc={connect:()=>{},frequency:{
        setValueAtTime:(f,t)=>calls.push(['tone',osc.type,f,t]),
        exponentialRampToValueAtTime:(f,t)=>calls.push(['ramp',f,t]),
      },start:t=>calls.push(['start',t]),stop:t=>calls.push(['stop',t])};
      return osc;
    }
  };
  try {
    setSound(false);
    sound('click');
    assert.equal(instances,0);
    setSound(true);
    sound('loot');
    assert.equal(instances,1);
    assert.deepEqual(calls.slice(0,5),['resume',['tone','sine',680,3],['ramp',1156,3.2],['start',3],['stop',3.3]]);
    setSound(false);
    sound('nova');
    assert.equal(calls.at(-1),'suspend');
    assert.equal(calls.length,6);
    setSound(true);
    sound('strike');
    assert.equal(instances,1);
    assert.ok(calls.some(x=>Array.isArray(x)&&x[0]==='tone'&&x[1]==='triangle'&&x[2]===130));
    assert.ok(calls.some(x=>Array.isArray(x)&&x[0]==='ramp'&&x[1]===52));
  } finally {delete globalThis.AudioContext;}
});
