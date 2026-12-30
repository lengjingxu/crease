import { Feedback, useNotice } from "../store/feedback";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ShellProps } from "../store/workbench";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Folder,
  House,
  UserRound,
  Settings,
  Search,
  Sun,
  Moon,
  ListChecks,
  BookOpen,
  RotateCcw,
  CalendarDays,
  Filter,
  Bookmark,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Grid } from "./grid";
import { Detail } from "./detail";
import {
  samples,
  owners,
  columns,
  fields,
  all,
  queue,
  results,
  review,
  paginate,
  abnormal,
  type Project,
  type Query,
  type Field,
} from "./model";
import "@fontsource/outfit/latin-400.css";
import "@fontsource/outfit/latin-500.css";
import "@fontsource/syne/latin-600.css";
import "@/theme/crease.css";
import "./ledger.css";

type View = { q: Query; page: number; item: string; back: boolean };
type Position = { slot?: number; id: string; col: string; top: number; left: number };
type Modal = "筛选与排序" | "视图管理" | "批量复核" | "项目操作" | "使用说明" | "显示设置" | "批量分派";
type Saved = { views: Record<string, Query>; defaultName: string };
const initial: View = { q: queue, page: 1, item: "", back: false };
const key = "crease.ledger.views.v1";
const pageTop: Position = { id: "", col: "name", top: 0, left: 0 };
const hash = () => location.hash.slice(1);
function readViews(): Saved {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : { views: {}, defaultName: "" };
}
function start(): View {
  if (history.state?.ledger) return history.state.ledger;
  const saved = readViews();
  if (/^P-\d+$/.test(hash())) return { ...initial, q: all, item: hash() };
  return saved.defaultName ? { ...initial, q: saved.views[saved.defaultName] } : initial;
}
function Choice({
  label,
  value,
  items,
  change,
}: {
  label: string;
  value: string;
  items: string[];
  change: (v: string) => void;
}) {
  return (
    <label className="choice">
      <select
        className="crease-control"
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        <option value="">{label}</option>
        {items.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
      <ChevronDown size={14} />
    </label>
  );
}
export function Ledger({ nav, mobile: picker, dark, setDark }: ShellProps) {
  const [rows, setRows] = useState(samples);
  const [view, setView] = useState(start);
  const [saved, setSaved] = useState(readViews);
  const [width, setWidth] = useState(innerWidth);

  const [modal, setModal] = useState<Modal>();
  const [target, setTarget] = useState<Project>();
  const [selected, setSelected] = useState(new Set<string>());
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState("");
  const [cursor, setCursor] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const draft = drafts[view.item] ?? "";
  const [error, setError] = useState("");
  const [notice, setNotice] = useNotice();
  const [filters, setFilters] = useState(view.q);
  const [viewName, setViewName] = useState("");
  const [renaming, setRenaming] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const pos = useRef<Position | null>(
    history.state?.pos ?? (view.item ? { ...pageTop, id: view.item, col: "detail" } : null),
  );

  const bookmarks = useRef(new Map<string, { view: View; pos: Position }>());
  const locked = useRef(false);
  const { q, item } = view;
  const items = useMemo(() => results(rows, q), [rows, q]);
  const index = items.findIndex((r) => r.id === item);
  const active = items[index];
  const {
    visible,
    start: offset,
    pages,
    current,
  } = paginate(items, q.size, active ? Math.floor(index / q.size) + 1 : view.page);
  const pending = items.filter((r) => !r.reason);
  const count = rows.filter((r) => !r.reason && abnormal(r)).length;
  const overlay = width < 1360 && (width < 840 || width >= 988);
  const mobile = width < 988;
  const compact = mobile || (!q.compare && (!!active || width < 1348));
  const presets = {
    待复核异常: queue,
    全部项目: all,
    我的项目: { ...all, owner: "我" },
    已复核: { ...all, review: "已复核" },
  };
  const match = Object.entries({ ...saved.views, ...presets }).find(
    ([, v]) => JSON.stringify(v) === JSON.stringify(q),
  )?.[0];
  const scroller = () => root.current!.querySelector<HTMLElement>("[data-slot=table-container]")!;
  function position(id = cursor, col = "name"): Position {
    const el = scroller();
    return { id, col, slot: visible.findIndex((r) => r.id === id), top: el.scrollTop, left: el.scrollLeft };
  }
  // One entry for the list, one for the entire review sequence.
  function route(next: View, at: Position, push = false) {
    const write = push ? "pushState" : "replaceState";
    history[write]({ ledger: next, pos: at }, "", next.item ? "#" + next.item : "#ledger");
    pos.current = at;
    setView(next);
    setError("");
    setEditing("");
  }
  function focusRow(id: string, col = "name") {
    const tr = root.current!.querySelector<HTMLElement>('tr[data-id="' + CSS.escape(id) + '"]');
    const cell = tr?.querySelector<HTMLElement>('[data-col="' + col + '"]');
    const el = cell?.querySelector<HTMLElement>("[data-stop]:not(:disabled)") ?? cell;
    const focus = el?.offsetWidth ? el : tr?.querySelector<HTMLElement>(".project");
    if (!focus) return;
    setCursor(id);
    focus.focus({ preventScroll: true });
    const box = scroller(),
      rect = tr!.getBoundingClientRect(),
      bounds = box.getBoundingClientRect();
    const top = bounds.top + box.querySelector("thead")!.offsetHeight;
    if (rect.top < top) box.scrollTop += rect.top - top;
    else if (rect.bottom > bounds.top + box.clientHeight)
      box.scrollTop += rect.bottom - bounds.top - box.clientHeight;
  }
  useLayoutEffect(() => {
    locked.current = false;
    const p = pos.current;
    if (!p) {
      if (active && overlay)
        root.current?.querySelector<HTMLElement>("aside h2")?.focus({ preventScroll: true });
      return;
    }
    pos.current = null;
    const el = scroller();
    el.scrollTop = p.top;
    el.scrollLeft = p.left;
    if (p.id) {
      const target = visible.find((r) => r.id === p.id) ?? visible[Math.min(p.slot ?? 0, visible.length - 1)];
      if (target) focusRow(target.id, p.col);
      else root.current?.querySelector<HTMLElement>("h1")?.focus();
    }
    if (active && (overlay || p.col === "detail"))
      root.current?.querySelector<HTMLElement>("aside h2")?.focus({ preventScroll: true });
  }, [view, rows, overlay]);
  useEffect(() => {
    const resize = () => setWidth(innerWidth);
    resize();
    function pop() {
      if (hash() && hash() !== "ledger" && !/^P-\d+$/.test(hash())) return;
      const v: View = history.state?.ledger ?? start();
      pos.current = history.state?.pos ?? pageTop;
      setError("");
      setView(v);
      setModal(undefined);
      if (JSON.stringify(v.q) !== JSON.stringify(q)) clearSelection();
    }
    window.addEventListener("popstate", pop);
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("popstate", pop);
      window.removeEventListener("resize", resize);
    };
  }, [q]);
  useEffect(() => {
    // A scene switch resumes the in-memory project without backing into another scene.
    if (view.item && hash() === "ledger") {
      const resumed = { ...view, back: false };
      history.replaceState({ ledger: resumed, pos: position(view.item) }, "", "#" + view.item);
      setView(resumed);
    }
  }, []);
  useEffect(() => {
    document.title = (active ? active.name + " · " : "") + "项目台账 · CREASE";
    if (item && !active) {
      setNotice({ text: "当前结果中已无该项目" });
      route({ ...view, item: "", back: false, page: current }, pageTop);
    }
  }, [active, item]);
  function clearSelection() {
    setSelected(new Set());
    setExpanded(false);
  }
  function query(next: Query) {
    if (selected.size && !confirm("更改条件将清空已选项目，继续？")) return;
    clearSelection();
    setModal(undefined);
    route({ ...initial, q: next }, pageTop);
  }
  function navigate(next: Query) {
    if (selected.size && !confirm("切换视图将清空已选项目，继续？")) return;
    const at = position();
    const snap = { ...initial, q, page: current };
    const previous = bookmarks.current.get(JSON.stringify(next));
    bookmarks.current.set(JSON.stringify(q), { view: snap, pos: at });
    history.replaceState({ ledger: view, pos: at }, "");
    clearSelection();
    setModal(undefined);
    route(previous?.view ?? { ...initial, q: next }, previous?.pos ?? pageTop, true);
  }
  function page(n: number) {
    if (!active) history.replaceState({ ledger: view, pos: position() }, "");
    route({ ...initial, q, page: n }, pageTop, !active);
  }
  function open(id: string, col = "detail") {
    if (id === item) return;
    const page = Math.floor(items.findIndex((r) => r.id === id) / q.size) + 1;
    if (!active)
      history.replaceState(
        { ledger: { ...view, page: current }, pos: position(id, col === "detail" ? "name" : col) },
        "",
      );
    route({ ...view, page, item: id, back: !active || view.back }, position(id, col), !active);
  }
  function close() {
    if (view.back && hash() === item) {
      history.back();
      return;
    }
    route({ ...view, item: "", page: current }, position(item));
  }
  function move(id: string, step: number, col: string) {
    const dest = items[items.findIndex((r) => r.id === id) + step];
    if (!dest) return;
    if (active) open(dest.id, col);
    else route({ ...view, page: Math.floor(items.indexOf(dest) / q.size) + 1 }, position(dest.id, col));
  }
  function select(ids: string[], on: boolean) {
    const s = new Set(selected);
    for (const id of ids) on ? s.add(id) : s.delete(id);
    setSelected(s);
    if (!s.size) setExpanded(false);
  }
  function sort(sort: Field) {
    query({
      ...q,
      sort,
      direction: q.sort !== sort ? 1 : q.direction === 1 ? -1 : q.direction === -1 ? 0 : 1,
    });
  }
  function edit(id: string) {
    setEditing(id);
    if (!id && editing)
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) focusRow(editing);
      });
  }
  function show(kind: Modal) {
    setFilters(q);
    setViewName("");
    setRenaming("");
    setModal(kind);
  }
  // Only the latest local change is reversible. No server or background writes.
  function notify(text: string, at: Position) {
    setNotice({
      text,
      undo: () => {
        if (item && draft) setDrafts((prev) => ({ ...prev, [item]: draft }));
        setRows(rows);
        route(view, at);
        clearSelection();
        setNotice({ text: "已撤销" });
      },
    });
  }
  function update(ids: Set<string>, patch: Partial<Project>, label: string) {
    const at = position(visible.find((r) => ids.has(r.id))?.id ?? [...ids][0]);
    const data = rows.map((r) => (ids.has(r.id) ? { ...r, ...patch } : r));
    setRows(data);
    setModal(undefined);
    clearSelection();
    setEditing("");
    notify(label, at);
    const list = results(data, q);
    const i = list.findIndex((r) => r.id === at.id);
    const keep = active && list.some((r) => r.id === item);
    route(
      { ...view, item: keep ? item : "", page: i < 0 ? current : Math.floor(i / q.size) + 1 },
      i < 0 ? { ...at, id: list[offset]?.id ?? "" } : at,
    );
  }
  function submit(ids: Set<string>, reason: string, batch = false) {
    if (locked.current) return;
    if (!reason.trim()) {
      setError("请填写复核原因");
      document.getElementById("reason")?.focus();
      return;
    }
    locked.current = true;
    const done = review(rows, items, ids, reason);
    const next = batch ? "" : (done.next ?? "");
    const list = results(done.rows, q);
    const destination = list.findIndex((r) => r.id === next);
    const at = position(batch ? (visible.find((r) => ids.has(r.id))?.id ?? [...ids][0]) : item);
    setDrafts((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !ids.has(id))));
    setRows(done.rows);
    setModal(undefined);
    clearSelection();
    notify(batch ? "已复核 " + ids.size + " 条" : next ? item + " 已复核" : "已完成，本次队列已到末尾", at);
    route(
      {
        ...view,
        item: next,
        page: next ? Math.floor(destination / q.size) + 1 : current,
        back: !!next && view.back,
      },
      {
        ...at,
        id: next || list[Math.min(batch ? offset : index, list.length - 1)]?.id || "",
        col: next ? "detail" : "name",
      },
    );
  }
  function display(change: Partial<Query>) {
    route({ ...view, q: { ...q, ...change } }, position(item));
  }
  function save(v: Saved) {
    localStorage.setItem(key, JSON.stringify(v));
    setSaved(v);
  }
  const rail = (name: string, icon: ReactNode, action: () => void, chosen = false) => (
    <button
      className="crease-icon crease-action"
      key={name}
      aria-label={name}
      title={name}
      aria-current={chosen ? "page" : undefined}
      onClick={action}
    >
      {icon}
    </button>
  );
  const quick = (field: "kind" | "owner" | "review", label: string, values: string[], source = q) => (
    <Choice
      label={label}
      value={source[field]}
      items={values}
      change={(v) => {
        const next = { ...source, [field]: v };
        if (modal) setFilters(next);
        else query(next);
      }}
    />
  );
  const kinds = [queue.kind, "逾期", "超支", "待补录", "正常"];
  const checks = ["未复核", "已复核"];
  const reset = () => query({ ...all, roomy: q.roomy, compare: q.compare });
  const saveName = viewName.trim();
  const currentId = visible.some((r) => r.id === cursor) ? cursor : visible[0]?.id;
  const pageIds = visible.filter((r) => !r.reason).map((r) => r.id);
  const begin = visible.find((r) => !r.reason) ?? visible[0];
  const feedback = <Feedback {...{ notice, setNotice }} />;
  return (
    <div
      ref={root}
      className={"ledger crease-workspace" + (q.roomy ? " roomy" : "") + (active ? " inspecting" : "")}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing || modal) return;
        if (e.key === "Escape") {
          if (active) close();
          else clearSelection();
        }
      }}
    >
      <nav className="crease-rail" inert={overlay && !!active} aria-label="台账快捷入口">
        {nav}
        <hr className="w-8 my-1" />
        {rail("全部项目", <House />, () => navigate(all), match === "全部项目")}
        {rail("我的项目", <Folder />, () => navigate({ ...all, owner: "我" }), q.owner === "我")}
        {rail("待复核异常", <ClipboardList />, () => navigate(queue), match === "待复核异常")}
        {rail("已复核", <ListChecks />, () => navigate({ ...all, review: "已复核" }), q.review === "已复核")}
        {rail("保存的视图", <Bookmark />, () => show("视图管理"))}
        {rail("使用说明", <BookOpen />, () => show("使用说明"))}
        {rail("显示设置", <Settings />, () => show("显示设置"))}
      </nav>
      <header className="crease-toolbar" inert={overlay && !!active}>
        <strong>CREASE</strong>
        <b>项目管理</b>
        {picker}
        <span className="grow" />
        {!(active && overlay) && feedback}
        {rail("切换明暗", dark ? <Sun /> : <Moon />, () => setDark(!dark))}
        {rail("使用说明", <UserRound />, () => show("使用说明"))}
      </header>
      <main inert={overlay && !!active}>
        <section className="headline">
          <h1 tabIndex={-1} className="crease-engraved">
            项目台账
          </h1>
          <div className={active ? "counts crease-tag" : "counts crease-tag crease-ink"}>
            <span>全部 {rows.length.toLocaleString("en-US")}</span>
            <span>异常 {count}</span>
            <span>已选 {selected.size}</span>
          </div>
          <div className="tools">
            {selected.size ? (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSelected(new Set(pending.map((r) => r.id)));
                    setExpanded(true);
                  }}
                >
                  选择全部筛选结果 ({pending.length})
                </Button>
                <Button size="sm" variant="ghost" onClick={clearSelection}>
                  取消
                </Button>
                <Button size="sm" variant="secondary" onClick={() => show("批量分派")}>
                  批量分派
                </Button>
                <Button size="sm" onClick={() => show("批量复核")}>
                  批量复核 ({selected.size})
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="secondary" onClick={() => show("视图管理")}>
                  {mobile && match === "待复核异常" ? "待复核" : (match ?? "未保存")}
                  <ChevronDown />
                </Button>
                {mobile &&
                  ["逾期", "超支"].map((kind) => (
                    <Button
                      size="sm"
                      key={kind}
                      variant="secondary"
                      aria-pressed={q.kind === kind}
                      onClick={() => query({ ...q, kind: q.kind === kind ? queue.kind : kind })}
                    >
                      {kind}
                    </Button>
                  ))}
                {!active && (
                  <Button size="sm" disabled={!begin} onClick={() => open(begin.id)}>
                    {begin?.reason ? "查看记录" : "开始复核"}
                  </Button>
                )}
              </>
            )}
          </div>
        </section>
        <section className="filters">
          <label className="lookup">
            <Search size={17} />
            <Input
              type="search"
              aria-label="搜索编号或项目名称"
              placeholder="搜索编号或项目名称"
              value={q.search}
              onChange={(e) => query({ ...q, search: e.target.value })}
            />
          </label>
          {!mobile && (
            <>
              {quick("owner", "负责人", owners)}
              {quick("kind", "异常类型", kinds)}
              {quick("review", "复核状态", checks)}
              <Button size="sm" variant="secondary" onClick={() => show("筛选与排序")}>
                <CalendarDays />
                {q.from || q.to ? "已选日期" : "到期范围"}
                <ChevronDown />
              </Button>
            </>
          )}
          <Button size="sm" variant="secondary" onClick={() => show("筛选与排序")}>
            <Filter />
            {mobile ? "筛选 " + [q.kind, q.owner, q.review, q.from, q.to].filter(Boolean).length : "更多条件"}
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw />
            重置
          </Button>
        </section>
        {mobile && (
          <div className="mobile-scope">
            <button
              className="crease-control crease-action"
              onClick={() => select(pageIds, !pageIds.every((id) => selected.has(id)))}
              disabled={!pageIds.length}
            >
              {pageIds.length && pageIds.every((id) => selected.has(id)) ? "取消本页" : "全选本页"}
            </button>
            <button className="crease-control crease-action" onClick={() => show("筛选与排序")}>
              {[q.owner, q.kind, q.review, q.from, q.to].filter(Boolean).join(" · ") || "全部条件"} ·{" "}
              {columns[q.sort][0]}
              {q.direction > 0 ? "↑" : q.direction < 0 ? "↓" : ""}
            </button>
          </div>
        )}
        <div
          className="grid-area"
          onFocus={(e) => {
            const id = e.target.closest("tr")?.dataset.id;
            if (id) setCursor(id);
          }}
        >
          <Grid
            rows={visible}
            query={q}
            mobile={mobile}
            compact={compact}
            cursor={currentId}
            selected={selected}
            select={select}
            current={item}
            open={open}
            sort={sort}
            move={move}
            claim={(r) => update(new Set([r.id]), { owner: "我" }, "已认领 " + r.id)}
            more={(r) => {
              setTarget(r);
              show("项目操作");
            }}
            editing={editing}
            edit={edit}
            rename={(r, name) => update(new Set([r.id]), { name }, "名称已保存")}
          />
          {!visible.length && (
            <div className="empty">
              <p>{!count && match === "待复核异常" ? "异常项目已全部复核" : "没有匹配的项目"}</p>
              <Button variant="secondary" onClick={reset}>
                清除条件
              </Button>
            </div>
          )}
        </div>
        <footer>
          <span role={notice ? undefined : "status"}>
            {items.length ? offset + 1 : 0}–{offset + visible.length} / {items.length}
            <span className="unit"> 条</span>
          </span>
          <select
            className="crease-control"
            aria-label="每页条数"
            value={q.size}
            onChange={(e) => query({ ...q, size: Number(e.target.value) })}
          >
            {[25, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}
                {width < 371 ? "" : " 条/页"}
              </option>
            ))}
          </select>
          <button
            className="crease-icon crease-action"
            aria-label="上一页"
            disabled={current === 1}
            onClick={() => page(current - 1)}
          >
            <ChevronLeft />
          </button>
          <select
            className="crease-control"
            aria-label="当前页"
            value={current}
            onChange={(e) => page(Number(e.target.value))}
          >
            {Array.from({ length: pages }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}
                {width < 371 ? "/" : " / "}
                {pages}
              </option>
            ))}
          </select>
          <button
            className="crease-icon crease-action"
            aria-label="下一页"
            disabled={current === pages}
            onClick={() => page(current + 1)}
          >
            <ChevronRight />
          </button>
        </footer>
      </main>
      {active && (
        <Detail
          result={overlay ? feedback : null}
          remaining={pending.length}
          row={active}
          prev={index > 0}
          next={index < items.length - 1}
          close={close}
          move={(n) => move(item, n, "detail")}
          submit={() => submit(new Set([item]), draft)}
          draft={draft}
          error={error}
          change={(v) => {
            setDrafts((prev) => ({ ...prev, [item]: v }));
            setError("");
          }}
        />
      )}
      <Dialog
        open={!!modal}
        onOpenChange={(on) => {
          if (!on) setModal(undefined);
        }}
      >
        <DialogContent className="ledger-dialog">
          <DialogTitle>{modal}</DialogTitle>
          <DialogDescription>
            {modal === "使用说明"
              ? "本地虚构样本，核对日为 2030-06-18。重新打开文件将恢复原始数据。"
              : "项目台账 · " + items.length + " 条结果"}
          </DialogDescription>
          {modal === "筛选与排序" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                query(filters);
              }}
            >
              {quick("owner", "负责人", owners, filters)}
              {quick("kind", "异常类型", kinds, filters)}
              {quick("review", "复核状态", checks, filters)}
              <label>
                到期起日
                <Input
                  type="date"
                  value={filters.from}
                  onChange={(e) => setFilters({ ...filters, from: e.target.value })}
                />
              </label>
              <label>
                到期止日
                <Input
                  type="date"
                  min={filters.from}
                  value={filters.to}
                  onChange={(e) => setFilters({ ...filters, to: e.target.value })}
                />
              </label>
              <label>
                排序字段
                <select
                  className="crease-control"
                  value={filters.sort}
                  onChange={(e) => setFilters({ ...filters, sort: e.target.value as Field })}
                >
                  {fields.map((f) => (
                    <option key={f} value={f}>
                      {columns[f][0]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                排序方向
                <select
                  className="crease-control"
                  value={filters.direction}
                  onChange={(e) => setFilters({ ...filters, direction: +e.target.value })}
                >
                  <option value="1">升序</option>
                  <option value="-1">降序</option>
                  <option value="0">取消排序</option>
                </select>
              </label>
              <Button>应用条件</Button>
            </form>
          )}
          {modal === "项目操作" && target && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                update(
                  new Set([target.id]),
                  { name: String(form.get("name")).trim(), owner: String(form.get("owner")) },
                  "项目已更新",
                );
              }}
            >
              <label>
                {target.id} · 项目名称
                <Input name="name" required pattern=".*\S.*" defaultValue={target.name} />
              </label>
              <label>
                负责人
                <select className="crease-control" name="owner" defaultValue={target.owner}>
                  {owners.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <Button>保存修改</Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setModal(undefined);
                  open(target.id);
                }}
              >
                打开详情
              </Button>
            </form>
          )}
          {modal?.startsWith("批量") && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                if (modal === "批量复核") submit(selected, String(form.get("reason")), true);
                else
                  update(selected, { owner: String(form.get("owner")) }, "已分派 " + selected.size + " 条");
              }}
            >
              <p>
                {expanded ? "全部筛选结果" : "按勾选项目"} · 匹配 {items.length} 条，已复核{" "}
                {items.length - pending.length} 条，未选 {pending.length - selected.size} 条。本次提交{" "}
                {selected.size} 条。
              </p>
              <details>
                <summary>核对编号</summary>
                <p className="max-h-32 overflow-auto">{[...selected].join("、")}</p>
              </details>
              {modal === "批量复核" ? (
                <label>
                  复核原因
                  <Input required pattern=".*\S.*" name="reason" />
                </label>
              ) : (
                <label>
                  分派给
                  <select className="crease-control" name="owner">
                    {owners.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              )}
              <Button>
                确认{modal} {selected.size} 条
              </Button>
            </form>
          )}
          {modal === "使用说明" && (
            <>
              <p>从未复核的异常中选择项目，填写原因后处理。已完成的记录可在「已复核」视图查询。</p>
              <p>
                方向键移动，Enter 查看，空格勾选，F2 编辑名称，Esc 取消编辑或返回。行内编辑按 Enter
                保存，失焦取消。
              </p>
              <Button
                variant="secondary"
                onClick={() => {
                  setModal(undefined);
                  query({ ...all, owner: "我" });
                }}
              >
                查看我的项目
              </Button>
              <Button variant="secondary" onClick={() => show("显示设置")}>
                显示设置
              </Button>
            </>
          )}
          {modal === "显示设置" && (
            <>
              <Button variant="secondary" onClick={() => setDark(!dark)}>
                {dark ? "切换浅色" : "切换深色"}
              </Button>
              <Button variant="secondary" onClick={() => display({ roomy: !q.roomy })}>
                {q.roomy ? "恢复默认密度" : "加大行高和操作区"}
              </Button>
              {!mobile && (
                <Button variant="secondary" onClick={() => display({ compare: !q.compare })}>
                  {q.compare ? "恢复响应式列" : "侧看时保留全部列"}
                </Button>
              )}
              <Button onClick={() => setModal(undefined)}>完成</Button>
            </>
          )}
          {modal === "视图管理" && (
            <>
              {Object.entries({ ...presets, ...saved.views }).map(([name, v]) => (
                <div className="saved-view" key={name}>
                  <Button variant="secondary" onClick={() => query(v)}>
                    {name}
                    {saved.defaultName === name ? " · 默认" : ""}
                  </Button>
                  {Object.hasOwn(saved.views, name) && (
                    <>
                      <Button
                        variant="ghost"
                        onClick={() =>
                          save({ ...saved, defaultName: saved.defaultName === name ? "" : name })
                        }
                      >
                        {saved.defaultName === name ? "取消默认" : "设为默认"}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setRenaming(name);
                          setViewName(name);
                        }}
                      >
                        改名
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          if (!confirm("删除视图「" + name + "」？")) return;
                          const views = { ...saved.views };
                          delete views[name];
                          setRenaming("");
                          setViewName("");
                          save({ views, defaultName: saved.defaultName === name ? "" : saved.defaultName });
                        }}
                      >
                        删除
                      </Button>
                    </>
                  )}
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (Object.hasOwn(saved.views, saveName) && !confirm("覆盖此视图？")) return;
                  const views = { ...saved.views, [saveName]: renaming ? saved.views[renaming] : q };
                  if (renaming) delete views[renaming];
                  save({
                    views,
                    defaultName: renaming && saved.defaultName === renaming ? saveName : saved.defaultName,
                  });
                  setModal(undefined);
                }}
              >
                <label>
                  {renaming ? "修改视图名称" : "保存当前查询、排序、列模式、密度和每页条数"}
                  <Input
                    placeholder="输入视图名称"
                    maxLength={12}
                    value={viewName}
                    onChange={(e) => setViewName(e.target.value)}
                  />
                </label>
                <Button
                  disabled={
                    !saveName ||
                    renaming === saveName ||
                    ["待复核异常", "全部项目", "我的项目", "已复核", "__proto__"].includes(saveName)
                  }
                >
                  {renaming ? "确认改名" : "另存为视图"}
                </Button>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
