import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Action, Frame, focusRow, useScene } from "./shared";
import { storeName, totals, usageGroups } from "./operations";

const amount = (v: number) => v.toLocaleString("en-US");
const delta = (v: number) => (v > 0 ? "+" : "") + amount(v);
type Line = { store: string; target: number; actual: number; code?: string; name?: string };
export function SalesFollowup() {
  const { frame, data, report, fail } = useScene("sales-followup");
  const { sales } = data;
  const all = totals(sales.totals);
  const [ascending, sort] = useState(true),
    [filter, choose] = useState("");
  const [store, open] = useState(sales.selected),
    [code, pick] = useState(sales.draft.code);
  const [tasks, setTasks] = useState<Record<string, typeof sales.draft>>({});
  const [drafts, save] = useState<Record<string, typeof sales.draft>>({});
  const key = [sales.period, sales.project, store, code].join("/");
  const product = sales.products.find((r) => r.store === store && r.code === code)!;
  const saved = tasks[key];
  const task = saved ??
    drafts[key] ?? {
      ...sales.draft,
      store,
      code,
      owner: ({ Y: "01", S: "21", L: "31", X: "41" } as Record<string, string>)[store],
    };
  const edit = (patch: Partial<typeof task>) => {
    save({ ...drafts, [key]: { ...task, ...patch } });
    fail("");
  };
  const sorted = (a: Line, b: Line) => (a.actual - a.target - b.actual + b.target) * (ascending ? 1 : -1);
  function select(id: string) {
    open(id);
    pick(sales.products.filter((r) => r.store === id).sort(sorted)[0].code);
    fail("");
  }
  function create() {
    if (saved) return;
    if (!task.due || Date.parse(task.due) <= Date.parse(data.asOf)) {
      fail("截止时间须晚于快照时间");
      focusRow("sales-due");
      return;
    }
    if (!task.note.trim()) {
      fail("请填写跟进内容");
      focusRow("sales-note");
      return;
    }
    setTasks({ ...tasks, [key]: task });
    report(
      "create",
      key,
      product.name + " · 已创建跟进",
      () => {
        setTasks(tasks);
        open(store);
        pick(code);
        choose(filter);
      },
      task,
    );
  }
  function table(rows: Line[], items = false) {
    return (
      <table className="money">
        <thead>
          <tr>
            <th>{items ? "商品" : "门店"}</th>
            <th>目标</th>
            <th>实销</th>
            <th>达成率</th>
            <th>差额</th>
          </tr>
        </thead>
        <tbody>
          {rows.sort(sorted).map((r) => {
            const t = totals([r]);
            return (
              <tr
                key={r.code ?? r.store}
                data-selected={items ? code === r.code : store === r.store}
                onClick={() => {
                  if (r.code) {
                    pick(r.code);
                    fail("");
                    focusRow("follow");
                  } else {
                    select(r.store);
                    focusRow("product-list");
                  }
                }}
              >
                <th>
                  <Action id={items ? "sku-" + r.code : "sales-" + r.store}>
                    {items ? (
                      <>
                        <small>{r.code}</small>
                        {r.name}
                      </>
                    ) : (
                      storeName(r.store, data)
                    )}
                  </Action>
                </th>
                <td>{amount(r.target)}</td>
                <td>{amount(r.actual)}</td>
                <td>{t.rate}</td>
                <td className={t.delta < 0 ? "loss" : "gain"}>{delta(t.delta)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }
  return (
    <Frame
      frame={frame}
      title="销售目标跟进"
      back={() => focusRow("sku-" + code)}
      badge="夏日陈列"
      tools={
        <>
          <span>2030年6月 · 截至 06/20 18:00 · 元</span>
          <select
            className="crease-control"
            aria-label="门店范围"
            value={filter}
            onChange={(e) => {
              choose(e.target.value);
              if (e.target.value) select(e.target.value);
            }}
          >
            <option value="">云湾区全部</option>
            {sales.totals.map((r) => (
              <option value={r.store} key={r.store}>
                {storeName(r.store, data)}
              </option>
            ))}
          </select>
        </>
      }
    >
      <div className="op-columns sales-layout">
        <section>
          <div className="numbers">
            {[
              ["全区目标", amount(all.target)],
              ["实销", amount(all.actual)],
              ["达成率", all.rate],
              ["差额", delta(all.delta)],
            ].map(([k, v]) => (
              <div key={k}>
                {k}
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <div className="op-line">
            <h3>门店排行</h3>
            <Action onClick={() => sort(!ascending)}>按差额{ascending ? "升序 ↑" : "降序 ↓"}</Action>
          </div>
          {table(sales.totals.filter((r) => !filter || r.store === filter))}
          <h3 id="product-list" tabIndex={-1}>
            云湾区 / {storeName(store, data)} / 商品明细
          </h3>
          {table(
            sales.products.filter((r) => r.store === store),
            true,
          )}
        </section>
        <section className="op-detail">
          <h2 id="follow" tabIndex={-1}>
            {saved ? "已有跟进" : "创建跟进"}
          </h2>
          <h3>
            {storeName(store, data)} · {code} {product.name}
          </h3>
          <label>
            负责人
            <select
              disabled={!!saved}
              className="crease-control"
              value={task.owner}
              onChange={(e) => edit({ owner: e.target.value })}
            >
              {["01", "11", "13", "21", "22", "31", "41"].map((id) => (
                <option key={id} value={id}>
                  店员{id}
                </option>
              ))}
            </select>
          </label>
          <label>
            截止时间
            <Input
              disabled={!!saved}
              id="sales-due"
              type="datetime-local"
              value={task.due.slice(0, 16)}
              onChange={(e) => edit({ due: e.target.value ? e.target.value + ":00+08:00" : "" })}
            />
          </label>
          <label>
            跟进内容
            <textarea
              disabled={!!saved}
              id="sales-note"
              value={task.note}
              onChange={(e) => edit({ note: e.target.value })}
            />
          </label>
          {!saved && (
            <div className="op-actions">
              <Action
                onClick={() => {
                  const next = { ...drafts };
                  delete next[key];
                  save(next);
                  fail("");
                }}
              >
                重置
              </Action>
              <Button data-write="" onClick={create}>
                创建跟进
              </Button>
            </div>
          )}
        </section>
      </div>
    </Frame>
  );
}

export function UsageReview() {
  const { frame, data, report, fail } = useScene("usage-review");
  const { usage } = data;
  const [features, save] = useState(usage.features);
  const [person, pick] = useState("22"),
    [word, search] = useState(""),
    [filter, choose] = useState(""),
    [onlyOverlap, toggle] = useState(false);
  const [review, open] = useState(false),
    [proofs, set] = useState<Record<string, string>>({});
  const [show, details] = useState(false);
  const all = usageGroups(usage.scope, features);
  const ids = usage.scope.filter(
    (id) =>
      (!filter || features.some((f) => f.project === filter && f.matched.includes(id))) &&
      (!onlyOverlap || all.overlap.includes(id)) &&
      ("店员" + id).includes(word.trim()),
  );
  const selected = ids.includes(person) ? person : ids[0];
  const state = (id: string) =>
    all.confirmed.includes(id) ? "已确认" : all.only.includes(id) ? "仅匹配" : "未覆盖";
  const pending = features.find((f) => f.matched.includes(selected) && !f.confirmed.includes(selected));
  const key = [usage.period, usage.bu, pending?.project, pending?.feature, selected].join("/");
  const project = (p: string) => data.projects[p as keyof typeof data.projects];
  function reset() {
    open(false);
    details(false);
    fail("");
  }
  function confirm() {
    if (!pending) return;
    if (proofs[key]?.trim() !== pending.project + "-" + selected) {
      fail("凭证与本月排班记录不符");
      focusRow("proof");
      return;
    }
    save(features.map((f) => (f === pending ? { ...f, confirmed: [...f.confirmed, selected] } : f)));
    reset();
    report(
      "confirm-evidence",
      key,
      "店员" + selected + " 已确认 · 余 " + (all.only.length - 1) + " 人仅匹配",
      () => {
        save(features);
        pick(selected);
      },
      proofs[key],
    );
  }
  return (
    <Frame
      frame={frame}
      title="爱门店月度用量确认"
      badge="2030年6月"
      tools={usage.bu}
      back={() => {
        reset();
        focusRow("person-" + selected);
      }}
    >
      <div className="op-line usage-counts">
        <strong>应覆盖 {usage.scope.length} 人</strong>已确认 {all.confirmed.length} 人　仅匹配{" "}
        {all.only.length} 人　未覆盖 {all.missing.length} 人
      </div>
      <div className="op-columns usage-layout">
        <section>
          <h3>项目与功能</h3>
          <div className="branch">
            <Action
              aria-pressed={!filter && !onlyOverlap}
              onClick={() => {
                choose("");
                toggle(false);
                search("");
                reset();
              }}
            >
              {usage.bu}
            </Action>
            {features.map((f) => (
              <Action
                key={f.project}
                aria-pressed={filter === f.project}
                onClick={() => {
                  choose(f.project);
                  toggle(false);
                  reset();
                }}
              >
                {project(f.project)} · {f.feature} {new Set(f.matched).size} 人
              </Action>
            ))}
          </div>
        </section>
        <section>
          <div className="op-line">
            <h2>人员覆盖 · {ids.length} 人</h2>
            <Input
              type="search"
              aria-label="搜索人员"
              placeholder="搜索人员"
              value={word}
              onChange={(e) => {
                search(e.target.value);
                reset();
              }}
            />
          </div>
          <table className="usage-table">
            <thead>
              <tr>
                <th>人员</th>
                {features.map((f) => (
                  <th key={f.project}>{f.feature}</th>
                ))}
                <th>用量状态</th>
              </tr>
            </thead>
            <tbody>
              {ids.map((id) => (
                <tr
                  data-selected={selected === id}
                  key={id}
                  onClick={() => {
                    pick(id);
                    reset();
                    focusRow("usage-person");
                  }}
                >
                  <th>
                    <Action id={"person-" + id}>店员{id}</Action>
                  </th>
                  {features.map((f) => (
                    <td key={f.project}>
                      {f.confirmed.includes(id) ? "已确认" : f.matched.includes(id) ? "仅匹配" : "—"}
                    </td>
                  ))}
                  <td>{state(id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!ids.length && <p>无匹配人员，请清除筛选</p>}
          <Action
            aria-pressed={onlyOverlap}
            onClick={() => {
              choose("");
              search("");
              toggle(!onlyOverlap);
              reset();
            }}
          >
            跨项目重叠 {all.overlap.length} 人
          </Action>
          {all.overlap.map((i) => "店员" + i).join("、")}
          <p>
            去重后　
            {features.length === 2 && (
              <>
                {features.map((f) => new Set(f.matched).size).join(" + ")} − {all.overlap.length} ={" "}
              </>
            )}
            {all.matched.length} 人
          </p>
        </section>
        {selected && (
          <section className="op-detail">
            <h2 id="usage-person" tabIndex={-1}>
              店员{selected} <span className="crease-tag crease-ink">{state(selected)}</span>
            </h2>
            {features
              .filter((f) => f.matched.includes(selected))
              .map((f) => (
                <div key={f.project}>
                  <h3>
                    {project(f.project)} · {f.feature}
                  </h3>
                  <p>
                    确认凭证　{f.confirmed.includes(selected) ? f.project + "-" + selected + " 已核对" : "暂无"}
                  </p>
                  {show && (
                    <p>
                      匹配记录 · {usage.period} / {f.feature} / 店员{selected}
                    </p>
                  )}
                </div>
              ))}
            {pending && <p>缺少确认凭证，暂不计入已确认</p>}
            {all.missing.includes(selected) ? (
              <p>本月无功能匹配记录</p>
            ) : (
              <Action aria-expanded={show} onClick={() => details(!show)}>
                {show ? "收起" : "查看"}匹配明细
              </Action>
            )}
            {pending &&
              (review ? (
                <>
                  <label>
                    核对凭证 · 样例 {pending.project}-{selected}
                    <Input
                      autoFocus
                      id="proof"
                      value={proofs[key] ?? ""}
                      onChange={(e) => {
                        set({ ...proofs, [key]: e.target.value });
                        fail("");
                      }}
                    />
                  </label>
                  <div className="op-actions">
                    <Action onClick={reset}>取消</Action>
                    <Button data-write="" onClick={confirm}>
                      确认凭证
                    </Button>
                  </div>
                </>
              ) : (
                <Button onClick={() => open(true)}>复核差异</Button>
              ))}
          </section>
        )}
      </div>
    </Frame>
  );
}
