import test from 'node:test';
import assert from 'node:assert/strict';
import { FieldInput } from '../../../src/field-input.ts';
test('choosing a foe supersedes travel and strike release preserves the selected foe',()=>{
  const input=new FieldInput();
  input.moveTo({x:3,y:4});
  input.chooseFoe(19);
  assert.equal(input.target,undefined);
  input.beginStrike();
  assert.equal(input.enemyTarget,19);
  assert.equal(input.heldAttack,true);
  input.releaseStrike();
  assert.equal(input.enemyTarget,19);
  assert.equal(input.heldAttack,false);
});
test('clearing focus drops travel and held strike; a fresh move has no stale target',()=>{
  const input=new FieldInput();
  const destination={x:7,y:9};
  input.chooseFoe(25);
  input.beginStrike();
  input.clear();
  assert.deepEqual([input.target,input.enemyTarget,input.heldAttack],[undefined,undefined,false]);
  input.moveTo(destination);
  assert.deepEqual(input.target,destination);
  assert.equal(input.enemyTarget,undefined);
  input.beginStrike();
  assert.equal(input.target,undefined);
});
