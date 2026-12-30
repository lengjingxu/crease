import { useRef, useState } from "react";
import { useBreakpoint, useNotice, Feedback } from "./feedback";
import { Check, ChevronDown, ChevronRight, CircleAlert, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table } from "@/components/ui/table";
import { money } from "../ledger/model";
import { catalog, lineInfo, type Line } from "./data";
import { Title } from "./title";

const key = "crease.purchase.draft.v1";
const initial = {
  supplier: "松岸文具",
  store: "云桥店",
  due: "2030-06-21",
  date: "2030-06-18",
  payment: "月结",
  memo: "文具补货",
  lines: catalog.map(({ code, price }, i) => ({ code, qty: i === 14 ? "0" : "10", price })),
};
const labels = {
  supplier: "供应商",
  store: "收货门店",
  due: "交期",
  date: "采购日期",
  payment: "结算方式",
  memo: "备注",
};
const columns = { code: "商品编码", qty: "数量", price: "单价" };
export function Purchase() {
  const compact = useBreakpoint("(max-width:987px)");
  const tablet = useBreakpoint("(min-width:840px) and (max-width:987px)");
  const [active, edit] = useState(-1);
  const [notice, setNotice] = useNotice();
  const [order, setOrder] = useState(initial);
  const [status, setStatus] = useState("草稿");
  const [expanded, expand] = useState(false);
  const [scan, setScan] = useState("");
  const [saved, setSaved] = useState(() => {
    try {
      return !!localStorage.getItem(key);
    } catch {
      return false;
    }
  });
  const root = useRef<HTMLElement>(null);
  const done = status === "已提交";
  const { lines } = order;
  const info = lines.map(lineInfo);
  const errors: { id: string; text: string }[] = [];
  if (!order.supplier.trim()) errors.push({ id: "supplier", text: "请输入供应商" });
  if (!order.store.trim()) errors.push({ id: "store", text: "请输入收货门店" });
  if (!order.date) errors.push({ id: "date", text: "请选择采购日期" });
  if (!order.due || order.due < order.date) errors.push({ id: "due", text: "交期不得早于采购日期" });
  if (!lines.length) errors.push({ id: "scan", text: "请添加商品" });
  info.forEach(({ error, field }, i) => {
    if (error) errors.push({ id: field + i, text: "第" + (i + 1) + "行 " + error });
  });
  function focus(id: string) {
    if (id in labels) expand(true);
    const row = id.match(/^(code|qty|price)([0-9]+)$/);
    if (row) {
      edit(Number(row[2]));
      expand(false);
    }
    requestAnimationFrame(() => {
      const input = root.current?.querySelector<HTMLInputElement>("#" + id);
      input?.focus();
      input?.select();
      input?.scrollIntoView({ block: "nearest" });
    });
  }
  function patch(changes: Partial<typeof order>) {
    setOrder({ ...order, ...changes });
    setStatus("草稿");
  }
  function update(i: number, k: keyof Line, value: string) {
    const copy = lines.slice();
    if (k === "code") {
      const code = value.toUpperCase().trim();
      copy[i] = { ...lines[i], code, price: catalog.find((p) => p.code === code)?.price ?? "" };
    } else copy[i] = { ...lines[i], [k]: value };
    patch({ lines: copy });
  }
  function add() {
    const code = scan.trim().toUpperCase();
    const item = catalog.find((p) => p.code === code);
    if (code && !item) {
      setStatus("编码不存在");
      focus("scan");
      return;
    }
    patch({ lines: [...lines, { code, price: item?.price ?? "", qty: "1" }] });
    setScan("");
    focus((item ? "qty" : "code") + lines.length);
  }
  function field(k: keyof Line, i: number) {
    const { error, field } = info[i];
    const invalid = !!error && field === k;
    return (
      <Input
        id={k + i}
        aria-label={"第" + (i + 1) + "行" + columns[k]}
        list={k === "code" ? "catalog" : undefined}
        inputMode={k === "qty" ? "numeric" : k === "price" ? "decimal" : "text"}
        disabled={done}
        value={lines[i][k]}
        aria-invalid={invalid}
        aria-describedby={invalid ? "error" + i : undefined}
        onChange={(e) => update(i, k, e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={() => {
          if (k === "price" && !error && lines[i].price !== Number(lines[i].price).toFixed(2))
            update(i, k, Number(lines[i].price).toFixed(2));
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape" && compact) {
            edit(-1);
            requestAnimationFrame(() => document.getElementById("line" + i)?.focus());
            return;
          }
          if (e.key === "Tab" && e.shiftKey && k === "code" && i > 0) {
            e.preventDefault();
            focus("price" + (i - 1));
            return;
          }
          if (e.key === "Tab" && !e.shiftKey && k === "price" && i < lines.length - 1) {
            e.preventDefault();
            focus("code" + (i + 1));
            return;
          }
          if (e.key !== "Enter") return;
          e.preventDefault();
          if (invalid) {
            focus(k + i);
            return;
          }
          if (k === "price" && i === lines.length - 1) add();
          else focus(k === "price" ? "code" + (i + 1) : (k === "code" ? "qty" : "price") + i);
        }}
      />
    );
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(order));
    } catch {
      setStatus("暂存失败，请重试");
      return;
    }
    setSaved(true);
    setStatus("已暂存");
  }
  function restore() {
    if (!confirm("用本机暂存内容替换当前采购单？")) return;
    let raw;
    try {
      raw = localStorage.getItem(key);
    } catch {
      setStatus("读取失败，请重试");
      return;
    }
    if (!raw) {
      setStatus("暂存已移除");
      setSaved(false);
      return;
    }
    try {
      const copy = JSON.parse(raw);
      if (
        !Array.isArray(copy?.lines) ||
        Object.keys(labels).some((k) => typeof copy[k] !== "string") ||
        copy.lines.some((v: Line) => !v || [v.code, v.price, v.qty].some((n) => typeof n !== "string"))
      )
        throw Error();
      setOrder(copy);
    } catch {
      setStatus("暂存异常，请检查");
      return;
    }
    edit(-1);
    setNotice(undefined);
    setScan("");
    setStatus("已恢复");
  }
  function submit() {
    if (done) return;
    if (errors.length) {
      focus(errors[0].id);
      setStatus("请修正错误");
      return;
    }
    if (scan.trim()) {
      focus("scan");
      setStatus("请先添加商品");
      return;
    }
    try {
      localStorage.removeItem(key);
    } catch {
      setStatus("提交失败，请重试");
      return;
    }
    setNotice(undefined);
    setSaved(false);
    setStatus("已提交");
    requestAnimationFrame(() =>
      root.current?.querySelector<HTMLElement>(compact ? ".order-top .tally" : ".headline .tally")?.focus(),
    );
  }
  const issue = errors.length > 0 && (
    <div className="issue">
      <span role="alert" id="order-error">
        {compact && <CircleAlert size={16} aria-hidden />}
        {errors.length} 处错误 · {errors[0].text}
      </span>
      <Button size="sm" variant="secondary" onClick={() => focus(errors[0].id)}>
        定位错误{compact && <ChevronRight />}
      </Button>
    </div>
  );
  function remove(i: number) {
    const removed = lines[i];
    patch({ lines: lines.filter((_, j) => i !== j) });
    edit(-1);
    setNotice({
      text: removed.code + " 已删除",
      undo: () => {
        setOrder((o) => {
          const next = o.lines.slice();
          next.splice(i, 0, removed);
          return { ...o, lines: next };
        });
        setStatus("草稿");
        setNotice({ text: "已恢复 " + removed.code });
        focus("code" + i);
      },
    });
    requestAnimationFrame(() =>
      document
        .getElementById(
          lines.length === 1 ? "scan" : (compact ? "line" : "code") + Math.min(i, lines.length - 2),
        )
        ?.focus(),
    );
  }
  function editor(i: number) {
    const { product, error, cents } = info[i];
    return (
      <div className="line-edit" data-error={!!error}>
        <div>
          {field("code", i)}
          <strong>
            {product?.name} / {product?.unit}
          </strong>
          <Button
            size="icon"
            data-write=""
            variant="ghost"
            disabled={done}
            aria-label={"删除第" + (i + 1) + "行"}
            onClick={() => remove(i)}
          >
            <Trash2 />
          </Button>
        </div>
        <label>数量{field("qty", i)}</label>
        <label>单价{field("price", i)}</label>
        <div>
          <span id={"error" + i}>{error}</span>
          <b>小计 {money(cents / 100)}</b>
        </div>
      </div>
    );
  }
  return (
    <main ref={root} className="purchase">
      <Title title="采购单录入" badge={status} announce={!compact}>
        <span className="push">PO-0618</span>
      </Title>
      {compact && (
        <div className="order-top">
          <Button
            className="expand-order"
            variant="secondary"
            aria-expanded={expanded}
            onClick={() => expand(!expanded)}
          >
            <span className="truncate">
              {expanded ? "收起" : order.store} · {order.due.slice(5).replace("-", "/")} 交货
            </span>
            <ChevronDown className={expanded ? "rotate-180" : ""} />
          </Button>
          <span tabIndex={-1} role="status" className="tally crease-ink crease-tag">
            {status}
          </span>
          {saved && (
            <Button variant="secondary" onClick={restore}>
              <RotateCcw />恢复暂存
            </Button>
          )}
        </div>
      )}
      <fieldset data-expanded={expanded} className="order-fields" disabled={done}>
        {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
          <label key={k}>
            {labels[k]}
            {k === "payment" ? (
              <select
                className="crease-control"
                value={order.payment}
                onChange={(e) => patch({ payment: e.target.value })}
              >
                <option>月结</option>
                <option>现结</option>
              </select>
            ) : (
              <Input
                id={k}
                type={k === "date" || k === "due" ? "date" : "text"}
                value={order[k]}
                aria-invalid={errors.some((e) => e.id === k)}
                aria-describedby={errors[0]?.id === k ? "order-error" : undefined}
                onChange={(e) => patch({ [k]: e.target.value })}
              />
            )}
          </label>
        ))}
      </fieldset>
      <div className="bar">
        <strong>商品明细</strong>
        <Input
          id="scan"
          disabled={done}
          value={scan}
          list="catalog"
          placeholder="扫码或输入商品编码"
          aria-label="输入商品编码"
          aria-invalid={status === "编码不存在"}
          onChange={(e) => {
            setScan(e.target.value);
            if (status === "编码不存在") setStatus("草稿");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) add();
          }}
        />
        <datalist id="catalog">
          {catalog.map((p) => (
            <option key={p.code} value={p.code}>
              {p.name}
            </option>
          ))}
        </datalist>
        <Button size="sm" variant="secondary" onClick={add} disabled={done}>
          <Plus />
          新增行
        </Button>
        <span className="push hint">
          <kbd>Tab</kbd> 下一格　<kbd>Enter</kbd> 下一行
        </span>
      </div>
      {compact && issue}
      <Feedback {...{ notice, setNotice }} />
      {compact && (
        <div className="line-head">
          <span>商品</span>
          <span>数量 × 单价</span>
          <span>小计</span>
        </div>
      )}
      <Table>
        <thead>
          <tr>
            {["行号", "商品编码", "商品名称", "单位", "数量", "单价（元）", "小计（元）", "校验", "操作"].map(
              (v) => (
                <th key={v}>{v}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {lines.map((r, i) => {
            const { product, error, cents } = info[i];
            if (compact)
              return (
                <tr key={i} data-error={!!error} aria-selected={active === i}>
                  <td colSpan={9}>
                    {active === i && !tablet && !done ? (
                      editor(i)
                    ) : (
                      <div className="line">
                        <button
                          id={"line" + i}
                          aria-expanded={active === i}
                          disabled={done}
                          onClick={() => focus("code" + i)}
                        >
                          {r.code} {product?.name}
                        </button>
                        <button
                          aria-label={"修改第" + (i + 1) + "行数量"}
                          disabled={done}
                          onClick={() => focus("qty" + i)}
                        >
                          {r.qty} ×
                        </button>
                        <button
                          aria-label={"修改第" + (i + 1) + "行单价"}
                          disabled={done}
                          onClick={() => focus("price" + i)}
                        >
                          {r.price}
                        </button>
                        <button disabled={done} onClick={() => focus("qty" + i)}>
                          {money(cents / 100)}
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            return (
              <tr key={i} data-error={!!error}>
                <td>{String(i + 1).padStart(2, "0")}</td>
                <td>{field("code", i)}</td>
                <td>{product?.name}</td>
                <td>{product?.unit}</td>
                <td>{field("qty", i)}</td>
                <td>{field("price", i)}</td>
                <td>{money(cents / 100)}</td>
                <td id={"error" + i} title={error}>
                  {error || <Check size={16} aria-label="通过" />}
                </td>
                <td>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={"删除第" + (i + 1) + "行"}
                    disabled={done}
                    data-write=""
                    onClick={() => remove(i)}
                  >
                    <Trash2 />
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </Table>
      {tablet && (
        <section className="order-side">
          {active >= 0 && !done ? editor(active) : "选择商品编辑数量与单价"}
        </section>
      )}
      <div className="dock">
        {!compact && issue}
        <div className="push">
          <span>{compact ? "¥" : "合计（元）"}</span>
          <output aria-live="off" aria-label="合计金额">
            {money(info.reduce((n, x) => n + x.cents, 0) / 100)}
          </output>
        </div>
        {!compact && saved && (
          <Button variant="secondary" onClick={restore}>
            恢复暂存
          </Button>
        )}
        <Button variant="secondary" disabled={done} data-write="" onClick={save}>
          暂存
        </Button>
        <Button data-write="" disabled={done} onClick={submit}>
          {done ? "已提交" : "提交采购单"}
        </Button>
      </div>
    </main>
  );
}
