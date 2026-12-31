import assert from "node:assert/strict";
import { test } from "node:test";
import data from "../examples/store/sample.json" with { type: "json" };
import { plan, changeShift } from "../examples/store/data.ts";
import { region, shortage, validate, totals, usageGroups, workMinutes } from "../examples/store/operations.ts";

const grid = plan(0);
const preview = { version: 0, store: "Y", date: data.transfer.date, person: "21", period: "early" };
const check = (opts, rows = grid, v = 0) => validate(data, rows, undefined, { ...preview, ...opts }, v);
test("transfer checks both stores, scheduled overlap, version, and target", () => {
  assert.equal(check({}), "");
  assert.match(check({ person: "22" }), /14:00–16:00 冲突/);
  assert.match(check({ person: "31" }), /调出后缺 1 人/);
  assert.match(check({ store: "S" }), /没有缺口/);
  assert.match(check({ date: "2030-06-22" }), /更新/);
  assert.match(check({}, grid, 1), /更新/);
  assert.match(check({}, changeShift(grid, 4, 8, "早班")), /没有缺口/);
  assert.match(check({ period: "late" }), /没有缺口/);
  assert.match(validate(data, grid, preview, { ...preview, store: "X" }, 0), /不可调/);
});
test("regional gaps and guide never net different stores, preview is immutable", () => {
  const before = region(data, grid);
  assert.equal(shortage(before), 2);
  const after = region(data, grid, preview);
  assert.deepEqual(
    after.filter((r) => r.period === "early").map((r) => r.count),
    [6, 5, 4, 5],
  );
  assert.deepEqual(
    before.filter((r) => r.gap).map((r) => r.store),
    data.assistant.result,
  );
  assert.deepEqual(
    after.filter((r) => r.gap).map((r) => r.store),
    ["X"],
  );
  assert.equal(shortage(after), 1);
  assert.deepEqual(region(data, grid), before);
});
test("shift times and evidence", () => {
  assert.equal(workMinutes("08:00", "16:00"), 480);
  assert.equal(workMinutes("08:00", "08:12"), 12);
  assert.ok(workMinutes("16:00", "08:00") < 0);
  assert.ok(Number.isNaN(workMinutes("", "16:00")));
  assert.equal(data.inspection[1].after, null);
});
test("weighted sales, no zero division or duplicated amounts", () => {
  assert.deepEqual(totals(data.sales.totals), { actual: 93000, target: 100000, rate: "93%", delta: -7000 });
  for (const row of data.sales.totals)
    assert.deepEqual(totals(data.sales.products.filter((x) => x.store === row.store)), totals([row]));
  assert.equal(totals([]).rate, "未设目标");
  assert.equal(totals([data.sales.products[2]]).rate, "97.5%");
});
test("person dedup across projects and functions, disjoint states", () => {
  const { scope, features } = data.usage;
  const initial = usageGroups(scope, features);
  assert.deepEqual(initial, {
    confirmed: ["01", "11", "13", "21"],
    only: ["22"],
    missing: ["31"],
    matched: ["01", "11", "13", "21", "22"],
    overlap: ["13", "21"],
  });
  assert.deepEqual(usageGroups([...scope, "01"], [...features, features[0]]), initial);
  assert.equal(usageGroups(scope, [...features, { ...features[1], confirmed: ["22"] }]).confirmed.length, 5);
});
