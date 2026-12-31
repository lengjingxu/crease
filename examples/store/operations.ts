import { plan, type Shift } from "./data.ts";
import sample from "./sample.json" with { type: "json" };
export type Sample = typeof sample;
export type Schedule = { grid: Shift[][]; undo: Shift[][][] };
export type Period = "early" | "late";
export type Selection = { store: string; period: Period; person: string; date: string; version: number };
export const storeName = (id: string, data = sample) => (data.stores as Record<string, string>)[id];
export const shiftName = { early: "早班", late: "晚班" } as const;
export const periods = Object.keys(shiftName) as Period[];
export function region(data: Sample, grid = plan(0), move?: Selection) {
  return data.transfer.coverage.flatMap(({ store, ...cells }) =>
    periods.map((period) => {
      const { assigned, need } = cells[period];
      const local = store === "Y" ? grid.filter((row) => row[4] === shiftName[period]).length : assigned;
      const count =
        local +
        (move?.period === period
          ? Number(move.store === store) -
            Number(store === data.transfer.candidates.find((c) => c.person === move.person)?.store)
          : 0);
      return { store, period, count, need, gap: Math.max(0, need - count) };
    }),
  );
}
export const shortage = (rows: ReturnType<typeof region>) => rows.reduce((n, r) => n + r.gap, 0);
export function validate(
  data: Sample,
  grid: Shift[][],
  move: Selection | undefined,
  s: Selection,
  version: number,
) {
  if (s.version !== version || s.date !== data.transfer.date) return "排班已更新，请重新预览";
  const rows = region(data, grid, move);
  const target = rows.find((r) => r.store === s.store && r.period === s.period);
  if (!target?.gap) return "该班次没有缺口";
  const p = data.transfer.candidates.find((p) => p.person === s.person);
  if (!p || p.store === s.store || move?.person === s.person) return "该人选不可调";
  if (p.assignedShift !== s.period) {
    const [a, b] = data.shifts[s.period],
      [c, d] = data.shifts[p.assignedShift as Period];
    return a < d && c < b ? (a > c ? a : c) + "–" + (b < d ? b : d) + " 冲突" : "无同班次排班";
  }
  const source = rows.find((r) => r.store === p.store && r.period === s.period);
  if (!source || source.count <= source.need) return "调出后缺 1 人";
  return "";
}
export function totals(rows: { target: number; actual: number }[]) {
  const target = rows.reduce((n, r) => n + r.target, 0),
    actual = rows.reduce((n, r) => n + r.actual, 0);
  return {
    target,
    actual,
    rate: target ? +((100 * actual) / target).toFixed(1) + "%" : "未设目标",
    delta: actual - target,
  };
}
export function usageGroups(scope: string[], features: Sample["usage"]["features"]) {
  const ids = [...new Set(scope)];
  const matched = ids.filter((id) => features.some((f) => f.matched.includes(id)));
  const confirmed = matched.filter((id) =>
    features.some((f) => f.matched.includes(id) && f.confirmed.includes(id)),
  );
  return {
    confirmed,
    only: matched.filter((id) => !confirmed.includes(id)),
    missing: ids.filter((id) => !matched.includes(id)),
    matched,
    overlap: ids.filter(
      (id) => new Set(features.filter((f) => f.matched.includes(id)).map((f) => f.project)).size > 1,
    ),
  };
}
export function workMinutes(start: string, end: string) {
  const minutes = (s: string) => {
    const [h, m] = s.split(":").map(Number);
    return h * 60 + m;
  };
  return minutes(end) - minutes(start);
}
