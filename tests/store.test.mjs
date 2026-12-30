import assert from "node:assert/strict";
import { test } from "node:test";
import { catalog, lineInfo, compare, plan, dates, coverage, changeShift } from "../examples/store/data.ts";

test("order amounts in cents and invalid entry", () => {
  const lines = catalog.map(({ code, price }, i) => ({ code, price, qty: i === 14 ? "0" : "10" }));
  const sum = () => lines.reduce((n, r) => n + lineInfo(r).cents, 0);
  assert.equal(lines.length, 15);
  assert.equal(sum(), 130000);
  assert.equal(lineInfo(lines[14]).field, "qty");
  lines[14].qty = "1";
  assert.equal(sum(), 130500);
  for (const patch of [{ price: "-1" }, { price: "1.123" }, { code: "BAD" }, { qty: "1.5" }, { qty: "" }])
    assert.ok(lineInfo({ ...lines[0], ...patch }).error);
  assert.equal(lineInfo({ code: "A01", qty: "3", price: "0.29" }).cents, 87);
});
test("reconciliation keeps original difference after marking and can undo both resolutions", () => {
  const initial = compare(false, false);
  assert.equal(initial.length, 17);
  assert.equal(initial.filter((r) => r.bill).length, 16);
  assert.equal(initial.filter((r) => r.state === "一致").length, 15);
  assert.deepEqual(
    initial.filter((r) => r.pending).map((r) => [r.id, r.delta, r.amount]),
    [
      ["N03", 150, 1200],
      ["N06", null, 80],
    ],
  );
  const resolved = compare(true, true);
  assert.equal(resolved.filter((r) => r.pending).length, 0);
  assert.equal(resolved[2].delta, 150);
  assert.equal(resolved[5].delta, 0);
  assert.deepEqual(compare(false, false), initial);
});
test("weekly totals use per-shift coverage and one assignment per person", () => {
  const grid = plan(0);
  assert.equal(grid.length, 14);
  assert.equal(grid.flat().length, 98);
  assert.deepEqual(dates(0), [
    "2030-06-17",
    "2030-06-18",
    "2030-06-19",
    "2030-06-20",
    "2030-06-21",
    "2030-06-22",
    "2030-06-23",
  ]);
  assert.equal(dates(1)[0], "2030-06-24");
  assert.deepEqual(
    coverage(grid).map((d) => d.gap),
    [0, 0, 0, 0, 1, 0, 0],
  );
  assert.equal(grid[8][4], "休");
  const filled = changeShift(grid, 4, 8, "早班");
  assert.equal(coverage(filled)[4].gap, 0);
  assert.equal(coverage(changeShift(filled, 4, 8, "早班"))[4].total, 11);
  assert.equal(coverage(changeShift(grid, 4, 8, "晚班"))[4].gap, 1);
  const swapped = changeShift(grid, 4, 8, grid[0][4], 0);
  assert.equal(swapped[0][4], "休");
  assert.deepEqual(coverage(swapped), coverage(grid));
  assert.equal(grid[8][4], "休");
});
