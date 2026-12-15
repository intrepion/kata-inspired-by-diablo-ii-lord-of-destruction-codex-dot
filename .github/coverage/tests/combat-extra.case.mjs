import test from "node:test";
import assert from "node:assert/strict";
import * as game from "../../../src/game.ts";

test("boss nova awards one ember and relic, and cannot re-award them on a corpse", () => {
  const s = game.newGame(17);
  assert.equal(game.collect(s), 0);
  assert.equal(game.salvage(s, 99999), false);
  game.enter(s);
  assert.equal(game.enter(s), false);
  s.room = 1;
  const room = s.rooms[1];
  const bell = room.foes.find((f) => f.kind === "bell");
  Object.assign(bell, { x: s.x + 24, y: s.y, hp: 1 });
  for (const f of room.foes)
    if (f !== bell) Object.assign(f, { x: 850, y: 490 });
  const before = s.gold;
  assert.equal(game.nova(s), true);
  assert.equal(s.gold - before, 43);
  assert.equal(s.embers, 1);
  assert.ok(room.drops.some((d) => d.x === bell.x && d.y === bell.y));
  assert.equal(game.collect(s), 1);
  assert.match(s.journal[0], /^1 relic gathered/);
  s.novaCd = 0;
  s.mana = 100;
  assert.equal(game.nova(s), true);
  assert.equal(s.embers, 1);
  assert.equal(s.gold - before, 43);
  assert.equal(room.drops.length, 0);
  s.mode = "dead";
  const gold = s.gold,
    ids = s.pack.map((r) => r.id);
  assert.equal(game.salvage(s, ids[0]), false);
  assert.deepEqual(
    s.pack.map((r) => r.id),
    ids,
  );
  assert.equal(s.gold, gold);
});

test("reaching a point stops automatically and a dash cannot go through the perimeter", () => {
  const s = game.newGame(17);
  game.enter(s);
  const before = { x: s.x, y: s.y };
  game.tick(s, 0.05, { dx: 0, dy: 0, target: { x: s.x + 3, y: s.y + 2 } });
  assert.deepEqual({ x: s.x, y: s.y }, before);
  assert.equal(game.dash(s, 0, 0), true);
  assert.deepEqual({ x: s.x, y: s.y }, before);
  s.dashCd = 0;
  s.y = 76;
  assert.equal(game.dash(s, 0, -1), true);
  assert.equal(s.y, 76);
});

test("a high seeded rarity roll creates a Sunbound relic with an allocated ID", () => {
  const s = game.newGame(17);
  s.seed = 1900;
  const id = s.nextId;
  const relic = game.makeRelic(s, "charm", 2);
  assert.equal(relic.id, id);
  assert.equal(s.nextId, id + 1);
  assert.equal(relic.rarity, 2);
  assert.match(relic.name, /^Sunbound /);
});
