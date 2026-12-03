import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../../../src/game.ts';
import {seedUi} from './saved-ui.fixture.mjs';

test('a finished keeper can begin the next cycle without losing character progress',async()=>{
  const prior=newGame(912);
  Object.assign(prior,{mode:'ending',room:5,embers:3,gold:88,level:2,points:1});
  prior.attributes.unspent=5;
  prior.rooms[5].cleared=true;
  const {get,data,click,state}=seedUi(prior);
  await import('../../../src/main.ts');
  assert.match(get('objective').innerHTML,/Oath fulfilled/);
  assert.match(get('overlay').innerHTML,/Cycle 1 complete/);
  assert.ok(get('interact').disabled);
  click(get('skills'));
  assert.ok(data('attribute','vitality').disabled);
  click(get('close-modal'));
  click(get('cycle-next'));
  assert.equal(state().cycle,2);
  assert.equal(state().mode,'town');
  assert.equal(state().room,0);
  assert.equal(state().embers,0);
  assert.equal(state().gold,88);
  assert.equal(state().level,2);
  assert.deepEqual(state().gear,prior.gear);
  assert.ok(state().rooms.every(room=>!room.cleared));
  assert.match(get('overlay').innerHTML,/Relic smith · 45g/);
});
