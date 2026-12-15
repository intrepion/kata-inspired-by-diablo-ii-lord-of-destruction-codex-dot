import test from "node:test";
import assert from "node:assert/strict";
import { newGame } from "../../../src/game.ts";
import { cameraAt, project } from "../../../src/projection.ts";
import { seedUi } from "./saved-ui.fixture.mjs";

test("veilstep follows directional keys, then the queued ground command after cooldown", async () => {
  const initial = newGame(36);
  initial.mode = "field";
  for (const foe of initial.rooms[0].foes) foe.hp = 0;
  initial.rooms[0].cleared = true;
  const { get, click, pointer, event, frame, state } = seedUi(initial);
  await import("../../../src/main.ts");
  const key = (key) => ({ key, target: get("world"), preventDefault() {} });
  event("keydown", key("ArrowRight"));
  click(get("dash"));
  assert.ok(
    state().x > initial.x && state().y < initial.y,
    "right moves east in the viewport",
  );
  let now = performance.now();
  for (const k of [
    "ArrowRight",
    "a",
    "ArrowLeft",
    "s",
    "ArrowDown",
    "w",
    "ArrowUp",
    "d",
  ]) {
    event("keydown", key(k));
    event("keydown", key("e"));
    event("keyup", key(k));
  }
  for (let i = 0; i < 59; i++) frame((now += 50));
  event("pagehide");
  const before = state();
  assert.equal(before.dashCd, 0);
  const toward = { x: before.x + 10, y: before.y + 190 };
  const { x, y } = project(toward, cameraAt(before));
  pointer("world", "pointerdown", {
    button: 0,
    clientX: x,
    clientY: y,
    preventDefault() {},
  });
  click(get("dash"));
  assert.ok(
    state().y > before.y,
    "with no keys held, veilstep follows the queued destination",
  );
});
