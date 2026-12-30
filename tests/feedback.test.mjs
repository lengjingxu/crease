import { test } from "node:test";
import assert from "node:assert/strict";
import { undoDuration, withBusy } from "../examples/store/timing.ts";

test("the undo window measures active time in milliseconds", () => {
  assert.equal(undoDuration, 8500);
});

test("fast work never flashes a busy indicator", async () => {
  const events = [];
  assert.equal(await withBusy(async () => 42, (v) => events.push(v)), 42);
  assert.deepEqual(events, []);
});

test("pending work shows once at 300 ms and stays until 800 ms even on failure", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 0 });
  t.mock.method(performance, "now", () => Date.now());
  const events = [];
  const result = withBusy(
    () => new Promise((_, reject) => setTimeout(() => reject(new Error("save failed")), 400)),
    (visible) => events.push([Date.now(), visible]),
  );
  t.mock.timers.tick(299);
  assert.deepEqual(events, []);
  t.mock.timers.tick(1);
  assert.deepEqual(events, [[300, true]]);
  t.mock.timers.tick(100);
  await Promise.resolve();
  t.mock.timers.tick(399);
  assert.equal(events.length, 1);
  t.mock.timers.tick(1);
  await assert.rejects(result, /save failed/);
  assert.deepEqual(events, [[300, true], [800, false]]);
});
