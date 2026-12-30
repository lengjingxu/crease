import { useRef, useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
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
  const [order, setOrder] = useState(initial);
  const [status, setStatus] = useState("草稿");
  const [expanded, expand] = useState(false);
  const [scan, setScan] = useState("");
  const [saved, setSaved] = useState(() => !!localStorage.getItem(key));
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
    localStorage.setItem(key, JSON.stringify(order));
    setSaved(true);
    setStatus("已暂存");
  }
  function restore() {
    if (!confirm("用本机暂存内容替换当前采购单？")) return;
    const raw = localStorage.getItem(key);
    if (!raw) {
      setStatus("暂存已移除");
      setSaved(false);
      return;
    }
    setOrder(JSON.parse(raw));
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
    localStorage.removeItem(key);
    setSaved(false);
    setStatus("已提交");
  }
  return (
    <main ref={root} className="purchase">
      <Title title="采购单录入" badge={status}>
        <span className="push">PO-0618</span>
      </Title>
      <Button className="expand-order" variant="outline" aria-expanded={expanded} onClick={() => expand(!expanded)}>
        {expanded ? "收起单据" : "单据信息"} · {order.store} · {order.due}
      </Button>
      <fieldset data-expanded={expanded} className="order-fields" disabled={done}>
        {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
          <label key={k}>
            {labels[k]}
            {k === "payment" ? (
              <select value={order.payment} onChange={(e) => patch({ payment: e.target.value })}>
                <option>月结</option>
                <option>现结</option>
              </select>
            ) : (
              <Input
                id={k}
                type={k === "date" || k === "due" ? "date" : "text"}
                value={order[k]}
                aria-invalid={errors.some((e) => e.id === k)}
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
          onChange={(e) => setScan(e.target.value)}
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
        <Button size="sm" variant="outline" onClick={add} disabled={done}>
          <Plus />
          新增行
        </Button>
        <span className="push hint">
          <kbd>Tab</kbd> 下一格　<kbd>Enter</kbd> 下一行
        </span>
      </div>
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
            return (
              <tr key={i} data-error={!!error}>
                <td>{String(i + 1).padStart(2, "0")}</td>
                <td>{field("code", i)}</td>
                <td>
                  {product?.name}
                  <span className="unit-mobile"> / {product?.unit}</span>
                </td>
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
                    onClick={() => {
                      patch({ lines: lines.filter((_, j) => i !== j) });
                      focus(lines.length === 1 ? "scan" : "code" + Math.min(i, lines.length - 2));
                    }}
                  >
                    <Trash2 />
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </Table>
      <div className="dock">
        {!!errors.length && (
          <div className="issue">
            <span role="alert">
              {errors.length} 处错误 · {errors[0].text}
            </span>
            <Button size="sm" variant="outline" onClick={() => focus(errors[0].id)}>
              定位
            </Button>
          </div>
        )}
        <div className="push">
          合计（元） <output>{money(info.reduce((n, x) => n + x.cents, 0) / 100)}</output>
        </div>
        {saved && (
          <Button variant="outline" onClick={restore}>
            恢复暂存
          </Button>
        )}
        <Button variant="outline" disabled={done} onClick={save}>
          暂存
        </Button>
        <Button disabled={done} onClick={submit}>
          {done ? "已提交" : "提交采购单"}
        </Button>
      </div>
    </main>
  );
}
