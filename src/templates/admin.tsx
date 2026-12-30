import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Download, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ConfirmDialog, StatePanel } from "@/components/kit/feedback";
import { SummaryStrip, ListDetail, useListHistory } from "@/components/kit/list-detail";
import { useToast } from "@/components/kit/toast";
import type { Project } from "./project-data";
export type { Project } from "./project-data";

import { amount, orders, pageSize, projectCsv, projectList, statuses } from "./project-list";

// Demo state survives switching library sections, never a reload.
let records: Project[] | undefined;
let selection: string[] | null = null;

export function AdminTemplate() {
  const [rows, setRows] = useState(records);
  const [phase, setPhase] = useState<"pending" | "loading" | "error">("pending");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (records) return;
    let stale = false;
    let shown = 0;
    const timer = setTimeout(() => {
      shown = performance.now();
      setPhase("loading");
    }, 300);
    import("./project-data")
      .then(async ({ projects }) => {
        clearTimeout(timer);
        if (shown) await new Promise((resolve) => setTimeout(resolve, Math.max(0, 500 - (performance.now() - shown))));
        if (!stale) setRows((records = projects));
      })
      .catch(() => {
        clearTimeout(timer);
        if (!stale) setPhase("error");
      });
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [attempt]);
  if (rows) return <Projects rows={rows} save={(next) => setRows((records = next))} />;
  if (phase === "pending") return <div aria-busy="true" />;
  return (
    <StatePanel
      state={phase}
      onAction={() => {
        setPhase("pending");
        retry((n) => n + 1);
      }}
    />
  );
}

function Choice({
  label,
  value,
  options,
  change,
}: {
  label: string;
  value: string;
  options: string[];
  change: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={change}>
      <SelectTrigger aria-label={label} className="shrink-0 gap-1 px-2 sm:min-w-36 sm:px-4">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        {options.map((s) => (
          <SelectItem key={s} value={s} className="min-h-11">
            {s}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Projects({ rows, save }: { rows: Project[]; save: (rows: Project[]) => void }) {
  const { toast } = useToast();
  const { params, update } = useListHistory("admin");
  const [create, setCreate] = useState(false),
    [confirm, setConfirm] = useState(false);
  const [batch, setBatch] = useState(selection !== null),
    [checked, setChecked] = useState<string[]>(selection ?? []);
  useLayoutEffect(() => {
    selection = batch ? checked : null;
  }, [batch, checked]);
  const { query, status, sort, detail, results, pages, page, start, visible, selected } = projectList(rows, params);
  const reset = (patch: Record<string, string>) => update({ page: "", item: "", detail: "", ...patch });
  const all = visible.every((r) => checked.includes(r.id));
  const completed = rows.filter((r) => r.status === "已完成").length;

  useLayoutEffect(() => {
    document.title = detail ? (selected?.name ?? "项目不存在") + " · 项目详情" : "项目管理 · CREASE";
  }, [detail, selected]);
  useEffect(
    () => () => {
      document.title = "CREASE · 组件与模板";
    },
    [],
  );

  function back() {
    if (history.state?.fromList) history.back();
    else {
      update({ detail: "", item: detail ?? "", page: String(page) });
      requestAnimationFrame(() => {
        (document.getElementById("row-" + detail) ?? document.getElementById("projects-title"))?.focus();
      });
    }
  }
  function exportCsv() {
    const csv = projectCsv(results);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "crease-projects.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("已导出 " + results.length + " 个项目");
  }
  const list = (
    <>
      <div className="flex gap-2 p-3 sm:gap-5 sm:p-5 lg:px-7">
        <label className="relative min-w-0 flex-1">
          <Search className="absolute top-1/2 left-3 -translate-y-1/2 size-4" />
          <Input
            id="project-search"
            aria-label="搜索项目"
            type="search"
            className="pl-9"
            placeholder="搜索项目"
            value={query}
            onChange={(e) => reset({ q: e.target.value })}
          />
        </label>
        <Choice label="按状态筛选" value={status} options={statuses} change={(status) => reset({ status })} />
      </div>
      {batch && (
        <div className="flex items-center justify-between px-3 text-sm">
          <label className="flex min-h-11 items-center gap-2">
            <Checkbox
              disabled={!visible.length}
              checked={!!visible.length && all}
              onCheckedChange={() =>
                setChecked(
                  all
                    ? checked.filter((id) => !visible.some((r) => r.id === id))
                    : [...new Set([...checked, ...visible.map((r) => r.id)])],
                )
              }
            />
            本页全选
          </label>
          <Button variant="outline" disabled={!checked.length} onClick={() => setConfirm(true)}>
            删除所选 ({checked.length})
          </Button>
        </div>
      )}
      <ul>
        {visible.map((r) => (
          <li className="crease-record" key={r.id}>
            {batch && (
              <label className="grid min-h-11 w-11 shrink-0 place-items-center">
                <Checkbox
                  id={"check-" + r.id}
                  aria-label={"选择" + r.name}
                  checked={checked.includes(r.id)}
                  onCheckedChange={(v) => setChecked(v ? [...checked, r.id] : checked.filter((id) => id !== r.id))}
                />
              </label>
            )}
            <button
              id={"row-" + r.id}
              aria-current={selected === r ? "true" : undefined}
              onClick={(e) => {
                e.currentTarget.focus({ preventScroll: true });
                if (matchMedia("(width < 768px)").matches) update({ item: r.id, detail: r.id }, true);
                else update({ item: r.id, detail: "" });
              }}
            >
              <span className="min-w-0">
                <strong>{r.name}</strong>
                <span className="mt-2 block text-sm">
                  {r.owner}
                  <span aria-hidden className="mx-2 opacity-50">
                    ·
                  </span>
                  {amount(r.budget)}
                </span>
              </span>
              <span className="record-status crease-tag">{r.status}</span>
              <ArrowRight className="size-4 shrink-0 md:hidden" />
            </button>
          </li>
        ))}
      </ul>
      {!results.length && (
        <StatePanel
          state="empty"
          title={rows.length ? "没有匹配的项目" : "还没有项目"}
          description={rows.length ? "换个关键词，或清除搜索和筛选。" : "新建项目后可以在这里查看交付计划。"}
          actionLabel={rows.length ? "清除条件" : "新建项目"}
          onAction={() => (rows.length ? reset({ q: "", status: "" }) : setCreate(true))}
        />
      )}
    </>
  );
  const panel = (
    <>
      <Button variant="ghost" className="mb-5 md:hidden" onClick={back}>
        <ArrowLeft />
        返回列表
      </Button>
      {selected ? (
        <Delivery project={selected} />
      ) : (
        <h2 data-detail-title tabIndex={-1}>
          {detail ? "项目已移除" : "暂无交付计划"}
        </h2>
      )}
    </>
  );
  return (
    <article className="crease-projects" data-detail={!!detail}>
      <div className="project-heading flex items-center justify-between">
        <h1 id="projects-title" tabIndex={-1} className="crease-title">
          项目管理
        </h1>
        <Button id="project-new" onClick={() => setCreate(true)}>
          <Plus />
          新建项目
        </Button>
      </div>
      <SummaryStrip
        items={[
          { label: "项目", value: rows.length },
          { label: "进行中", value: rows.filter((r) => r.status === "进行中").length },
          { label: "预算", value: amount(rows.reduce((n, r) => n + r.budget, 0)) },
        ]}
      />
      <ListDetail list={list} detail={panel} open={!!detail} />
      <div className="project-tools flex flex-wrap items-center gap-2 text-sm">
        <Choice label="项目排序" value={sort} options={orders} change={(sort) => reset({ sort })} />
        <Button
          variant="ghost"
          aria-pressed={batch}
          onClick={() => {
            setBatch(!batch);
            setChecked([]);
          }}
        >
          {batch ? "退出批量" : "批量选择"}
        </Button>
        <Button variant="ghost" onClick={exportCsv} disabled={!results.length}>
          <Download />
          导出
        </Button>
        <div className="ml-auto flex items-center gap-1">
          <span role="status">
            {results.length ? start + 1 : 0}–{start + visible.length} / {results.length} 条 · 第 {page} / {pages} 页
          </span>
          {[-1, 1].map((step) => (
            <Button
              key={step}
              size="icon"
              variant="ghost"
              aria-label={step < 0 ? "上一页" : "下一页"}
              disabled={page + step < 1 || page + step > pages}
              onClick={() => {
                reset({ page: String(page + step) });
                requestAnimationFrame(() => {
                  const first = document.querySelector<HTMLElement>(".crease-record button[id]");
                  first?.focus({ preventScroll: true });
                  first?.scrollIntoView({ block: "nearest" });
                });
              }}
            >
              {step < 0 ? <ChevronLeft /> : <ChevronRight />}
            </Button>
          ))}
        </div>
        <p className="w-full text-muted-foreground">
          已完成 {completed} 个 · 项目完成率 {rows.length ? Math.round((completed / rows.length) * 100) : 0}%
        </p>
      </div>
      <Dialog open={create} onOpenChange={setCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建项目</DialogTitle>
            <DialogDescription>项目保存在当前页面，刷新后重置。</DialogDescription>
          </DialogHeader>
          <ProjectForm
            onSave={(r) => {
              save([r, ...rows]);
              reset({ q: "", status: "", sort: "" });
              setCreate(false);
              toast("已创建项目");
            }}
          />
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={"删除 " + checked.length + " 个项目？"}
        description={
          rows
            .filter((r) => checked.includes(r.id))
            .map((r) => r.name)
            .join("、") + "。删除后无法撤销。"
        }
        onConfirm={() => {
          save(rows.filter((r) => !checked.includes(r.id)));
          setChecked([]);
          setBatch(false);
          setConfirm(false);
          update({
            page: String(
              Math.min(page, Math.max(1, Math.ceil(results.filter((r) => !checked.includes(r.id)).length / pageSize))),
            ),
            item: "",
            detail: "",
          });
          toast("已删除 " + checked.length + " 个项目");
          requestAnimationFrame(() => document.getElementById("projects-title")?.focus());
        }}
      />
    </article>
  );
}

function Delivery({ project: r }: { project: Project }) {
  return (
    <div aria-live="polite" aria-atomic="true">
      <h2 data-detail-title tabIndex={-1} className="w-fit text-xl font-semibold">
        交付计划
      </h2>
      <p className="mt-4 text-5xl font-medium tabular-nums">{r.progress}%</p>
      <Progress value={r.progress} aria-label="交付进度" className="mt-4 h-1.5 bg-foreground/10 [&>*]:transition-none" />
      <dl className="mt-6 grid gap-5">
        {[
          ["下一节点", r.milestone],
          ["交付日期", r.date],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-muted-foreground">{k}</dt>
            <dd className="mt-1 text-xl font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 border-t pt-4 font-medium">
        {r.name} · {r.status}
      </p>
      <p className="mt-1 text-sm">
        {r.owner} · ¥{r.budget.toLocaleString("zh-CN")} · {r.id}
      </p>
    </div>
  );
}

function ProjectForm({ onSave }: { onSave: (project: Project) => void }) {
  const lock = useRef(false);
  const [error, setError] = useState({ field: "", message: "" });
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (lock.current) return;
        const form = e.currentTarget,
          data = new FormData(form);
        const text = (key: string) => String(data.get(key)).trim();
        const name = text("name"),
          owner = text("owner"),
          budget = Number(text("budget"));
        function invalid(field: string, message: string) {
          setError({ field, message });
          form.querySelector<HTMLInputElement>('[name="' + field + '"]')?.focus();
        }
        if (!name) return invalid("name", "请输入项目名称");
        if (!owner) return invalid("owner", "请输入负责人");
        if (!text("budget") || !Number.isInteger(budget) || budget < 0 || budget > 1e8)
          return invalid("budget", "请输入 0 到 1 亿之间的整数金额");
        lock.current = true;
        onSave({
          id: "CR-" + crypto.randomUUID().slice(0, 6),
          name,
          owner,
          budget,
          status: "待启动",
          progress: 0,
          milestone: "项目启动",
          date: "待安排",
        });
      }}
    >
      {[
        ["name", "项目名称"],
        ["owner", "负责人"],
        ["budget", "预算（元）"],
      ].map(([key, label]) => (
        <label key={key} className="block text-sm">
          {label}
          <Input
            className="mt-2"
            required
            name={key}
            type={key === "budget" ? "number" : "text"}
            maxLength={key === "name" ? 40 : 20}
            defaultValue={key === "budget" ? 10000 : ""}
            aria-invalid={error.field === key}
            aria-describedby={error.field === key ? "project-error" : undefined}
            onChange={() => {
              if (error.field === key) setError({ field: "", message: "" });
            }}
          />
          {error.field === key && (
            <span id="project-error" role="alert" className="mt-1 block text-destructive">
              {error.message}
            </span>
          )}
        </label>
      ))}
      <Button className="w-full" type="submit">
        创建项目
      </Button>
    </form>
  );
}
