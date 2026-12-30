import { test } from "node:test";
import assert from "node:assert/strict";
import { samples, results, queue, all, money, review, status, paginate } from "../examples/ledger/model.ts";
const data = samples(),
  list = results(data, queue);
test("fixture and money match the ledger", () => {
  assert.equal(data.length, 1264);
  assert.equal(new Set(data.map((r) => r.id)).size, 1264);
  assert.equal(list.length, 63);
  assert.equal(list[1].name, "纸桥地图");
  assert.equal(list[1].id, "P-0042");
  assert.equal(money(list[1].actual - list[1].budget), "1,500.00");
  assert.equal(money(list[2].actual), "0.00");
  assert.equal(money(null), "—");
  assert.equal(money(-2000), "-2,000.00");
  assert.equal(status(data[44]), "待补录");
  assert.equal(list[4].id, "P-0046");
});
test("combined query, date bounds, zero, null last and stable ties", () => {
  assert.deepEqual(
    results(data, {
      ...queue,
      kind: "超支",
      search: "p-004",
      owner: "示例乙",
      to: "2030-06-13",
      from: "2030-06-13",
    }),
    [list[1]],
  );
  assert.equal(results(data, { ...queue, search: "纸桥" }).length, 1);
  for (const direction of [-1, 1]) {
    const sorted = results(data, { ...all, sort: "actual", direction });
    assert.equal(sorted.at(-1).actual, null);
    for (let i = 1; i < sorted.length - 1; i++) {
      const a = sorted[i - 1],
        b = sorted[i];
      assert.ok(a.actual === b.actual ? a.id < b.id : (a.actual - b.actual) * direction < 0);
    }
  }
  assert.equal(paginate([], 50, 2).current, 1);
  assert.equal(paginate(list, 50, 3).visible.length, 13);
});
test("two successive removals advance by ID; reject an empty reason and stale selection", () => {
  const ids = new Set([list[0].id]);
  assert.throws(() => review(data, list, ids, "  "), /原因/);
  const first = review(data, list, ids, "跟进");
  const remaining = results(first.rows, queue);
  assert.equal(remaining.length, 62);
  assert.equal(first.next, "P-0042");
  assert.throws(() => review(first.rows, remaining, ids, "重复"), /变化/);
  const second = review(first.rows, remaining, new Set([first.next]), "核对");
  assert.equal(second.next, "P-0043");
  assert.equal(results(second.rows, queue).length, 61);
  assert.equal(second.rows[41].actual, 19500);
  assert.equal(list[0].reason, "");
});
test("boundary, exclusion, no wrap", () => {
  const first = paginate(list, 50, 1).visible;
  assert.equal(review(data, list, new Set([first.at(-1).id]), "完成").next, list[50].id);
  const ids = new Set(first.map((r) => r.id));
  ids.delete(first[2].id);
  const batch = review(data, list, ids, "批量");
  assert.equal(results(batch.rows, queue).length, 14);
  assert.equal(results(batch.rows, queue)[0].id, first[2].id);
  assert.equal(review(data, list, new Set([list.at(-1).id]), "末条").next, undefined);
});
