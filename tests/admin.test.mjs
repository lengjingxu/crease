import { test } from "node:test";
import assert from "node:assert/strict";
import { projects } from "../src/templates/project-data.ts";
import { projectList, projectCsv, amount } from "../src/templates/project-list.ts";

const view = (query, data = projects) => projectList(data, new URLSearchParams(query));

test("progress uses the selected record, including 0 and 100", () => {
  assert.equal(view({}).selected.progress, 72);
  assert.equal(view({ item: "CR-002" }).selected.progress, 45);
  assert.equal(view({ item: "CR-003" }).selected.progress, 0);
  assert.equal(view({ item: "CR-004" }).selected.progress, 100);
  assert.equal(new Set(projects.map((p) => p.id)).size, projects.length);
});
test("filtered page and deep links retain stable IDs", () => {
  const state = { q: "城市", status: "进行中", sort: "预算降序", page: "2" };
  const v = view(state);
  assert.equal(v.pages, 2);
  assert.deepEqual(
    v.visible.map((p) => p.id),
    ["CR-008"],
  );
  assert.equal(view({ detail: "CR-011" }).page, 3);
  assert.equal(view({ detail: "CR-011" }).selected.name, "城市公共艺术");
  assert.equal(view({ detail: "missing" }).selected, undefined);
  assert.equal(
    view(
      state,
      projects.filter((p) => p.id !== "CR-008"),
    ).page,
    1,
  );
});
test("empty and invalid ranges are bounded and sorting leaves source intact", () => {
  const v = view({ q: "无匹配", page: "100" });
  assert.equal(v.page, 1);
  assert.equal(v.selected, undefined);
  assert.equal(view({ page: "1.5" }).page, 1);
  assert.equal(view({ page: "99" }).page, 3);
  assert.equal(view({ sort: "预算升序" }).selected.budget, 12000);
  assert.equal(view({ q: "周予" }).results.length, 3);
  assert.equal(view({}).selected.id, "CR-001");
  assert.equal(amount(18500), "1.85 万");
});
test("export covers all matching pages and quotes data", () => {
  const matches = view({ q: "城市", status: "进行中" }).results;
  assert.equal(projectCsv(matches).split("\n").length, 6);
  assert.ok(projectCsv([{ ...projects[0], name: '=a,"b"' }]).includes('"\'=a,""b"""'));
});
