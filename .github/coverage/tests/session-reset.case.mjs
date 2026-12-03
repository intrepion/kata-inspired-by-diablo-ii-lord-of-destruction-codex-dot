import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../../../src/game.ts';
import {seedUi} from './saved-ui.fixture.mjs';

test('blocked storage keeps the session playable and the reset requires a second click',async()=>{
 const {get,click}=seedUi(newGame(8),{storageBlocked:true});
 await import('../../../src/main.ts');
 assert.match(get('save-status').textContent,/session only/);
 click(get('enter'));
 assert.match(get('chapter-kicker').textContent,/DISTRICT 1/);
 click(get('pause'));
 assert.match(get('modal').innerHTML,/session only/);
 click(get('reset-confirm'));
 assert.match(get('modal').innerHTML,/replaces your current saved adventure/);
 click(get('close-modal'));
 assert.match(get('chapter-kicker').textContent,/DISTRICT 1/);
 click(get('pause'));click(get('reset-confirm'));click(get('reset-game'));
 assert.match(get('overlay').innerHTML,/Venture into the ruins/);
 assert.match(get('save-status').textContent,/session only/);
});
