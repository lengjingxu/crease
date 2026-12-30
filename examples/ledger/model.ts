export type Project = {
  id: string;
  name: string;
  owner: string;
  due: string;
  budget: number;
  actual: number | null;
  progress: number;
  updated: string;
  reason: string;
};
export const today = "2030-06-18";
export const owners = ["示例甲", "示例乙", "示例丙", "示例丁", "示例戊", "我"];
const names =
  "岩岸导视 纸桥地图 林间展架 海盐标识 星河字库 白塔灯箱 云台画册 山谷海报 青石门牌 松林路标 月湖导览 南岸灯箱 竹海画册 石桥海报 远山门牌 蓝湾路标 东林导览 银杏灯箱 沙丘画册 北岛海报 晨光门牌 望海路标".split(
    " ",
  );
const date = (day: number) => new Date(Date.UTC(2030, 5, day)).toISOString().slice(0, 10);
export function samples(): Project[] {
  return Array.from({ length: 1264 }, (_, i) => {
    const n = i + 1,
      j = n - 46,
      cycle = (n + 2) % 4;
    const budget = [20000, 10000, 12000, 16000][cycle];
    const row = {
      id: "P-" + String(n).padStart(4, "0"),
      name: names[n - 41] ?? "云岸计划 " + n,
      owner: owners[cycle],
      budget,
      reason: "",
      progress: 90 - 10 * cycle,
      updated: "06-18 09:" + String(30 + (j % 30)).padStart(2, "0"),
      due: date(21 + j),
    };
    if (n >= 41 && n <= 45) {
      const k = n - 41;
      return {
        ...row,
        owner: owners[k],
        budget: [30000, 18000, 42000, 12000, 16000][k],
        actual: [24000, 19500, 0, 12800, null][k],
        progress: [72, 100, 35, 80, 0][k],
        due: date([12, 13, 14, 20, 21][k]),
        updated: "06-18 09:" + [10, 15, 20, 26, 30][k],
      };
    }
    if (n >= 46 && n <= 104) return { ...row, actual: budget + 1000 };
    return {
      ...row,
      name: n === 1 ? "远山与海岸线公共空间导视系统联合设计项目" : row.name,
      actual: n === 2 ? -500 : budget - 2000,
      updated: "06-17 12:00",
      due: date(85 + (i % 180)),
    };
  });
}

export function status(r: Project) {
  if (r.actual === null) return "待补录";
  if (r.actual > r.budget) return "超支";
  if (r.due < today && r.progress < 100) return "逾期";
  return "正常";
}
export const abnormal = (r: Project) => ["超支", "逾期"].includes(status(r));
const formatter = new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = (n: number | null) => (n === null ? "—" : formatter.format(n));
export const columns = {
  id: ["编号", 100],
  name: ["项目名称", 208],
  owner: ["负责人", 88],
  status: ["异常状态", 96],
  due: ["到期日", 120],
  budget: ["预算（元）", 124],
  actual: ["实际（元）", 124],
  progress: ["进度", 84],
  updated: ["更新于", 124],
} as const;
export type Field = keyof typeof columns;
export const fields = Object.keys(columns) as Field[];
export const secondary: Field[] = ["owner", "progress", "updated"];
export type Query = {
  search: string;
  owner: string;
  kind: string;
  review: string;
  from: string;
  to: string;
  sort: Field;
  direction: number;
  size: number;
  roomy: boolean;
  compare: boolean;
};
export const all: Query = {
  search: "",
  owner: "",
  kind: "",
  review: "",
  from: "",
  to: "",
  sort: "due",
  direction: 1,
  size: 50,
  roomy: false,
  compare: false,
};
export const queue: Query = { ...all, kind: "逾期或超支", review: "未复核" };
const collator = new Intl.Collator("zh-CN", { numeric: true });
export function results(rows: Project[], q: Query) {
  const word = q.search.trim().toLowerCase();
  const key = (r: Project) => (q.sort === "status" ? status(r) : r[q.sort]);
  return rows
    .filter(
      (r) =>
        (!word || r.id.toLowerCase().includes(word) || r.name.toLowerCase().includes(word)) &&
        (!q.owner || q.owner === r.owner) &&
        (!q.kind || (q.kind === queue.kind ? abnormal(r) : q.kind === status(r))) &&
        (!q.review || q.review === (r.reason ? "已复核" : "未复核")) &&
        (!q.from || r.due >= q.from) &&
        (!q.to || r.due <= q.to),
    )
    .sort((a, b) => {
      const x = key(a),
        y = key(b);
      if (q.direction && (x === null) !== (y === null)) return x === null ? 1 : -1;
      const diff = typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y));
      return diff * q.direction || a.id.localeCompare(b.id);
    });
}

export function paginate(items: Project[], size: number, page: number) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * size;
  return { current, pages, start, visible: items.slice(start, start + size) };
}
export function review(rows: Project[], ordered: Project[], ids: Set<string>, reason: string) {
  if (!reason.trim()) throw new Error("请填写复核原因");
  const index = ordered.findIndex((r) => ids.has(r.id));
  if (index < 0 || ordered.filter((r) => ids.has(r.id) && !r.reason).length !== ids.size)
    throw new Error("记录已变化，请重新选择");
  const next = ordered.slice(index + 1).find((r) => !ids.has(r.id) && !r.reason);
  return { rows: rows.map((r) => (ids.has(r.id) ? { ...r, reason: reason.trim() } : r)), next: next?.id };
}
