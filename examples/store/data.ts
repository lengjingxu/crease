const names = "中性笔 铅笔 记号笔 橡皮 笔记本 便签纸 文件夹 订书机 剪刀 胶带 档案盒 直尺 胶水 复印纸 标签纸".split(
  " ",
);
const units = "盒盒盒盒本包个个把卷个把瓶包包";
const pad = (n: number) => String(n).padStart(2, "0");
export const catalog = names.map((name, i) => ({
  code: "A" + pad(i + 1),
  name,
  unit: units[i],
  price: [12, 8, 15, 5, 10, 6, 4, 20, 8, 2, 10, 3, 7, 20, 5][i].toFixed(2),
}));
export type Line = { code: string; qty: string; price: string };
export function lineInfo(line: Line) {
  const product = catalog.find((p) => p.code === line.code);
  let error = "",
    field: keyof Line = "code";
  if (!product) error = "请输入有效编码";
  else if (!/^\d{1,5}$/.test(line.qty) || +line.qty === 0) {
    field = "qty";
    error = line.qty === "0" ? "数量须大于0" : "数量须为 1–99999";
  } else if (!/^\d{1,6}(\.\d{1,2})?$/.test(line.price) || +line.price === 0) {
    field = "price";
    error = "单价 0.01–999999.99";
  }
  const cents = error ? 0 : Math.round(Number(line.price) * 100) * Number(line.qty);
  return { product, error, field, cents };
}

export const fees = [300, 100, 1200, 200, 500, 80, 400, 100, 600, 200, 300, 100, 500, 200, 500, 100, 300].map(
  (amount, i) => ({
    id: "N" + pad(i + 1),
    date: "06-" + pad(i + 1),
    amount,
    type: i === 2 ? "仓储费" : i % 2 === 0 ? "运费" : i % 4 === 1 ? "包装费" : "装卸费",
    bill: i === 5 ? null : { id: "S" + pad(i + 1), amount: i === 2 ? 1350 : amount },
  }),
);
export const supplement = { id: "S06", amount: 80 };
export function compare(matched: boolean, marked: boolean) {
  return fees.map((row) => {
    const bill = row.bill ?? (matched ? supplement : null);
    const delta = bill ? bill.amount - row.amount : null;
    const state = delta === null ? "未匹配" : delta ? (marked ? "已标记" : "差异") : row.bill ? "一致" : "已匹配";
    return { ...row, bill, delta, state, pending: state === "差异" || state === "未匹配" };
  });
}

export const people = Array.from({ length: 14 }, (_, i) => "店员" + pad(i + 1));
export const shifts = ["休", "早班", "晚班"] as const;
export type Shift = (typeof shifts)[number];
export const dates = (week: number) =>
  Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2030, 5, 17 + 7 * week + i)).toISOString().slice(0, 10));
export function plan(week: number): Shift[][] {
  return people.map((_, i) =>
    Array.from({ length: 7 }, (_, day) =>
      (((day - Math.floor(i / 2) - week) % 7) + 7) % 7 < 2 ? "休" : i % 2 ? "晚班" : "早班",
    ),
  );
}
export function coverage(grid: Shift[][]) {
  return grid[0].map((_, day) => {
    const early = grid.filter((row) => row[day] === "早班").length;
    const late = grid.filter((row) => row[day] === "晚班").length;
    const need = day === 4 ? 6 : 5;
    const gaps = [Math.max(0, need - early), Math.max(0, 5 - late)];
    return { need: need + 5, total: early + late, gap: gaps[0] + gaps[1], gaps };
  });
}
export function changeShift(grid: Shift[][], day: number, i: number, shift: Shift, other?: number) {
  const copy = grid.map((row) => row.slice());
  if (other !== undefined) copy[other][day] = grid[i][day];
  copy[i][day] = shift;
  return copy;
}
