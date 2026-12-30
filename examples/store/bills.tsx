import { useRef, useState } from "react";
import { Link2, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table } from "@/components/ui/table";
import { money } from "../ledger/model";
import { compare, supplement } from "./data";
import { Title } from "./title";

export function Bills() {
  const [word, search] = useState("");
  const [filter, setFilter] = useState("");
  const [id, setId] = useState("N03");
  const [marked, mark] = useState(false);
  const [matched, match] = useState(false);
  const [reason, describe] = useState("计费单价不一致");
  const [note, write] = useState("");
  const [candidate, choose] = useState("");
  const [message, tell] = useState("");
  const root = useRef<HTMLElement>(null);
  const all = compare(matched, marked);
  const rows = all.filter(
    (r) =>
      (!filter || filter === r.state) &&
      [r.id, r.bill?.id, r.type, r.date].some((v) => v?.includes(word.trim().toUpperCase())),
  );
  const selected = rows.find((r) => r.id === id) ?? rows.find((r) => r.pending) ?? rows[0];
  const pending = rows.filter((r) => r.pending);
  function select(next: string) {
    setId(next);
    tell("");
    const tr = root.current?.querySelector<HTMLElement>("#" + next);
    tr?.focus({ preventScroll: true });
    tr?.scrollIntoView({ block: "nearest" });
  }
  function jump(step: number) {
    const i = pending.indexOf(selected);
    select(pending[i < 0 ? (step > 0 ? 0 : pending.length - 1) : (i + step + pending.length) % pending.length].id);
  }
  function resolve() {
    if (selected.delta) {
      mark(!marked);
      tell(marked ? "已撤销标记" : "已标记差异");
    } else {
      match(!matched);
      choose("");
      tell(matched ? "已取消匹配" : "已匹配 S06");
    }
    setId(selected.id);
    setFilter("");
  }
  function reset() {
    setFilter("");
    search("");
    setId("N03");
    tell("");
  }
  return (
    <main className="bills" ref={root}>
      <Title
        title="费用对账"
        badge={
          "差异 " +
          all.filter((r) => r.state === "差异").length +
          "　未匹配 " +
          all.filter((r) => r.state === "未匹配").length
        }
      >
        <span className="push hint">
          内部 {all.length} 笔 · 供应商 {all.filter((x) => x.bill).length} 笔
        </span>
      </Title>
      <div className="bar">
        <span>2030年6月　松岸文具　云桥店</span>
        <select
          aria-label="对账状态"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            tell("");
          }}
        >
          <option value="">全部状态</option>
          {["一致", "差异", "未匹配", "已标记", "已匹配"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <Input
          type="search"
          aria-label="搜索单号或费用项"
          placeholder="搜索单号或费用项"
          value={word}
          onChange={(e) => {
            search(e.target.value);
            tell("");
          }}
        />
        <div className="push">
          <Button size="sm" variant="outline" disabled={!pending.length} onClick={() => jump(-1)}>
            <ArrowUp />
            上一处
          </Button>
          <Button size="sm" variant="outline" disabled={!pending.length} onClick={() => jump(1)}>
            <ArrowDown />
            下一处
          </Button>
        </div>
      </div>
      <Table>
        <thead>
          <tr>
            <th colSpan={4}>内部明细</th>
            <th rowSpan={2}>核对结果</th>
            <th colSpan={4}>供应商账单</th>
          </tr>
          <tr>
            {["日期", "单号", "费用项", "金额（元）", "日期", "账单号", "费用项", "金额（元）"].map((s, i) => (
              <th key={i}>{s}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              id={r.id}
              key={r.id}
              tabIndex={selected === r ? 0 : -1}
              aria-selected={selected === r}
              data-state={r.state}
              onClick={() => select(r.id)}
              onKeyDown={(e) => {
                if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                  e.preventDefault();
                  const next = rows[i + (e.key === "ArrowDown" ? 1 : -1)];
                  if (next) select(next.id);
                }
              }}
            >
              <td>{r.date}</td>
              <td>{r.id}</td>
              <td>{r.type}</td>
              <td>{money(r.amount)}</td>
              <td>
                {r.state === "一致" ? (
                  <Link2 size={16} aria-label="一致" />
                ) : r.state === "差异" ? (
                  "+" + money(r.delta)
                ) : (
                  r.state
                )}
              </td>
              {r.bill ? (
                <>
                  <td>{r.date}</td>
                  <td>{r.bill.id}</td>
                  <td>{r.type}</td>
                  <td>{money(r.bill.amount)}</td>
                </>
              ) : (
                <td colSpan={4}>
                  <span className="missing" aria-label="缺少账单">
                    —　　—　　—　　—
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      setId(r.id);
                      tell("");
                      requestAnimationFrame(() =>
                        root.current?.querySelector<HTMLSelectElement>("[name=bill]")?.focus(),
                      );
                    }}
                  >
                    匹配
                  </Button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </Table>
      {!selected ? (
        <div className="dock">
          没有匹配的明细
          <Button variant="outline" onClick={reset}>
            清除条件
          </Button>
        </div>
      ) : (
        <div className="dock">
          <div className="summary">
            <strong>{selected.delta ? "差异处理" : selected.state}</strong>
            {selected.id} ↔ {selected.bill?.id ?? "待匹配"}
            <span role="status">{message}</span>
            <span className="push">
              {selected.delta ? "账单多计 " + money(selected.delta) : money(selected.amount)} 元
            </span>
          </div>
          {!!selected.delta && (
            <>
              <label>
                差异原因
                <select disabled={marked} value={reason} onChange={(e) => describe(e.target.value)}>
                  <option>计费单价不一致</option>
                  <option>数量不一致</option>
                  <option>重复计费</option>
                  <option>其他</option>
                </select>
              </label>
              <Input
                aria-label="差异备注"
                readOnly={marked}
                value={note}
                onChange={(e) => write(e.target.value)}
                placeholder="待核实仓储单价"
              />
              <Button onClick={resolve}>{marked ? "撤销标记" : "标记差异"}</Button>
            </>
          )}
          {selected.delta === null && (
            <>
              <label>
                补录账单
                <select name="bill" value={candidate} onChange={(e) => choose(e.target.value)}>
                  <option value="">请选择账单</option>
                  <option value={supplement.id}>S06 · 06-06 包装费 {money(supplement.amount)} 元</option>
                </select>
              </label>
              <Button disabled={candidate !== supplement.id} onClick={resolve}>
                确认匹配
              </Button>
            </>
          )}
          {selected.state === "已匹配" && (
            <Button variant="outline" onClick={resolve}>
              取消匹配
            </Button>
          )}
        </div>
      )}
    </main>
  );
}
