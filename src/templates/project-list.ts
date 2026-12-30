import type { Project } from "./project-data";

export const statuses = ["全部状态", "进行中", "待启动", "已完成"];
export const orders = ["默认排序", "名称升序", "名称降序", "负责人升序", "负责人降序", "预算升序", "预算降序"];
export const amount = (n: number) => (n < 10000 ? n.toLocaleString("zh-CN") + " 元" : n / 10000 + " 万");
export const pageSize = 4;

export function projectList(rows: Project[], params: URLSearchParams) {
  const query = params.get("q") ?? "";
  const status = statuses.find((s) => s === params.get("status")) ?? statuses[0];
  const sort = orders.find((s) => s === params.get("sort")) ?? orders[0];
  const detail = params.get("detail");
  const results = rows.filter(
    (r) =>
      (status === statuses[0] || r.status === status) &&
      (r.name + r.owner + r.status + r.id).toLowerCase().includes(query.trim().toLowerCase()),
  );
  if (sort !== orders[0])
    results.sort((a, b) => {
      const field = sort.startsWith("名称") ? "name" : "owner";
      const diff = sort.startsWith("预算") ? a.budget - b.budget : a[field].localeCompare(b[field], "zh-CN");
      return sort.endsWith("升序") ? diff : -diff;
    });
  const pages = Math.max(1, Math.ceil(results.length / pageSize));
  const requested = Number(params.get("page"));
  const index = results.findIndex((r) => r.id === detail);
  const page =
    index >= 0
      ? Math.floor(index / pageSize) + 1
      : Math.min(pages, Math.max(1, Number.isInteger(requested) ? requested : 1));
  const start = (page - 1) * pageSize;
  const visible = results.slice(start, start + pageSize);
  const selected = detail
    ? rows.find((r) => r.id === detail)
    : (visible.find((r) => r.id === params.get("item")) ?? visible[0]);
  return { query, status, sort, detail, results, pages, page, start, visible, selected };
}

export function projectCsv(results: Project[]) {
  return (
    "\uFEFF项目,负责人,状态,预算\n" +
    results
      .map((r) =>
        [r.name, r.owner, r.status, r.budget]
          .map(
            (value) =>
              '"' +
              String(value)
                .replace(/^[=+@-]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\n")
  );
}
