import test from "node:test";
import assert from "node:assert/strict";
import { makeRelic, newGame } from "../../../src/game.ts";
import { cameraAt, project } from "../../../src/projection.ts";
import { seedUi } from "./saved-ui.fixture.mjs";

test("canvas orders replace held input and the pause dialog wraps keyboard focus", async () => {
  const initial = newGame(1337);
  initial.mode = "field";
  const relic = makeRelic(initial, "charm", 1);
  relic.name = "Keeper's Oath & Lantern";
  initial.pack.push(relic);
  initial.invulnerable = 0;
  initial.rooms[0].dangers.push({
    x: initial.x,
    y: initial.y,
    radius: 42,
    damage: 13,
    timer: 0.01,
  });
  const foes = initial.rooms[0].foes;
  for (const f of foes) if (f !== foes[0]) f.hp = 0;
  Object.assign(foes[0], { x: initial.x + 56, y: initial.y, hp: 1 });
  const { get, click, pointer, event, documentEvent, frame, state } =
    seedUi(initial);
  await import("../../../src/main.ts");
  let prevented = 0;
  const press = (key, options = {}) =>
    event("keydown", {
      key,
      target: get("world"),
      preventDefault() {
        prevented++;
      },
      ...options,
    });
  const send = (id, x, y, options = {}) =>
    pointer(id, "pointerdown", {
      clientX: x,
      clientY: y,
      button: 0,
      pointerId: 4,
      preventDefault() {
        prevented++;
      },
      ...options,
    });
  click(get("manage"));
  assert.match(get("modal").innerHTML, /Relic pack/);
  assert.match(get("modal").innerHTML, /Keeper&#39;s Oath &amp; Lantern/);
  press("Escape");
  press("Escape");
  assert.equal(document.activeElement, get("close-modal"));
  press("Tab", { shiftKey: true });
  assert.equal(document.activeElement, get("manual-save"));
  press("Tab", { shiftKey: false });
  assert.equal(document.activeElement, get("close-modal"));
  const before = prevented;
  send("world", 480, 336);
  send("strike", 0, 0);
  get("flask").onclick();
  assert.equal(
    state().flasks,
    initial.flasks,
    "paused game ignores action buttons",
  );
  assert.equal(
    prevented,
    before,
    "paused canvas and strike should not capture the pointer",
  );
  press("Escape");
  press(" ", { target: get("strike") });
  click(get("interact"));
  assert.equal(state().room, 0, "gather does not advance an uncleared chamber");
  const start = performance.now();
  frame(start + 50);
  event("pagehide");
  assert.ok(state().hp < initial.hp, "a due hazard damages the keeper");
  const point = project(foes[0], cameraAt(initial), 25);
  send("world", point.x, point.y, { button: 2 });
  send("world", NaN, point.y);
  send("world", point.x, point.y);
  assert.equal(document.activeElement, get("world"));
  const now = performance.now();
  frame(now + 2100);
  assert.equal(state().rooms[0].foes[0].hp, 0, "the selected foe was struck");
  frame(now + 2150);
  click(get("interact"));
  event("pointerup", { pointerId: 99 });
  send("strike", 0, 0);
  assert.equal(get("strike").captured, 4);
  event("pointerup", { pointerId: 4 });
  const openGround = project(
    { x: initial.x + 110, y: initial.y },
    cameraAt(state()),
  );
  send("world", openGround.x, openGround.y);
  frame(now + 2200);
  event("pagehide");
  assert.ok(
    state().x > initial.x,
    "clicking walkable ground should move the keeper",
  );
  send("world", -999, -999);
  const stopped = state();
  frame(now + 2250);
  event("pagehide");
  assert.equal(state().x, stopped.x, "an impassable destination clears travel");
  for (const key of ["ArrowLeft", "ArrowDown", "ArrowUp"]) {
    press(key);
    frame(now + 2300);
    event("keyup", { key });
  }
  document.hidden = false;
  documentEvent("visibilitychange");
  assert.equal(get("modal").innerHTML, "");
  document.hidden = true;
  documentEvent("visibilitychange");
  assert.match(get("modal").innerHTML, /Your adventure is paused/);
  documentEvent("visibilitychange");
  assert.match(get("modal").innerHTML, /Your adventure is paused/);
});
