import test from 'node:test';
import assert from 'node:assert/strict';
import { cameraAt, canvasPoint, groundAt, groundDirection, pickFoe, project } from '../../../src/projection.ts';
test('pointer mapping survives a resized canvas and off-origin camera',()=>{
  const camera=cameraAt({x:-30,y:75},1280,720);
  const rect={left:12,top:16,width:640,height:360};
  const world={x:-51,y:123};
  const point=project(world,camera);
  const client={x:rect.left+point.x/2,y:rect.top+point.y/2};
  const reconstructed=groundAt(canvasPoint(client,rect,camera),camera);
  assert.ok(Math.abs(world.x-reconstructed.x)<1e-8&&Math.abs(world.y-reconstructed.y)<1e-8);
  assert.equal(canvasPoint(client,{...rect,width:0},camera),null);
  assert.equal(canvasPoint({...client,y:Infinity},rect,camera),null);
  assert.deepEqual(groundDirection(0,0),{x:0,y:0});
});
test('isometric selection prefers a live frontmost foe and then the higher id at equal depth',()=>{
  const camera=cameraAt({x:0,y:0});
  const first={x:9,y:9,id:1,hp:4,kind:'brute'};
  const front={x:12,y:12,id:2,hp:4,kind:'bell'};
  const target=project(front,camera,24);
  assert.equal(pickFoe(target,camera,[first,front]),2);
  assert.equal(pickFoe(target,camera,[{...front,hp:0},first]),1);
  assert.equal(pickFoe(target,camera,[front,{...front,id:3,kind:'archer'}]),3);
  assert.equal(pickFoe({x:target.x+300,y:target.y},camera,[first,front]),undefined);
});
