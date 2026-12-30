import { Feedback, useNotice, useBreakpoint } from "./feedback";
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
  const [notice, setNotice] = useNotice();
  const compact = useBreakpoint("(max-width:987px)");
  const [completed, complete] = useState(false);
  const [notes, showNotes] = useState(false);
  const root = useRef<HTMLElement>(null);
  const all = compare(matched, marked);
  const inScope = (list: typeof all) =>
    list.filter(
      (r) =>
        (!filter || filter === r.state) &&
        [r.id, r.bill?.id, r.type, r.date].some((v) => v?.includes(word.trim().toUpperCase())),
    );
  const rows = inScope(all);
  const selected = rows.find((r) => r.id === id) ?? rows.find((r) => r.pending) ?? rows[0];
  const pending = rows.filter((r) => r.pending);
  function select(next: string) {
    setId(next);
    showNotes(false);
    const tr = root.current?.querySelector<HTMLElement>("#" + next);
    tr?.focus({ preventScroll: true });
    tr?.scrollIntoView({ block: "nearest" });
  }
  function jump(step: number) {
    const i = pending.indexOf(selected);
    select(
      pending[i < 0 ? (step > 0 ? 0 : pending.length - 1) : (i + step + pending.length) % pending.length].id,
    );
  }
  function resolve() {
    const diff = !!selected.delta;
    if (selected.delta === null && candidate !== supplement.id) return;
    const nextMark = diff ? !marked : marked,
      nextMatch = diff ? matched : !matched;
    const updated = compare(nextMatch, nextMark);
    const remaining = inScope(updated).filter((r) => r.pending);
    const next = remaining.find((r) => r.id > selected.id) ?? remaining[0];
    const text =
      selected.id +
      (diff ? (marked ? " 已撤销标记" : " 已标记差异") : matched ? " 已取消匹配" : " 已匹配 S06");
    complete(!remaining.length);
    mark(nextMark);
    match(nextMatch);
    showNotes(false);
    if (!diff) choose("");
    setId(next?.id ?? selected.id);
    setNotice({
      text: text + " · 全单剩余 " + updated.filter((r) => r.pending).length + " 处",
      undo: () => {
        complete(false);
        mark(marked);
        match(matched);
        setId(selected.id);
        setNotice({ text: selected.id + " 已撤销" });
        requestAnimationFrame(() => focusResult(selected.id));
      },
    });
    requestAnimationFrame(() => focusResult(next?.id));
  }
  function focusResult(key?: string) {
    const row = key ? root.current?.querySelector<HTMLElement>("#" + key) : null;
    const target = row ?? root.current?.querySelector<HTMLElement>(".dock");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest" });
  }
  function reset() {
    complete(false);
    setFilter("");
    search("");
    setId("N03");
    showNotes(false);
  }
  return (
    <main className="bills" ref={root}>
      <Title
        title="费用对账"
        badge={
          compact
            ? "剩余 " + pending.length + " 处"
            : "差异 " +
              all.filter((r) => r.state === "差异").length +
              "　未匹配 " +
              all.filter((r) => r.state === "未匹配").length
        }
      >
        <Feedback {...{ notice, setNotice }} />
        <span className="push hint">
          内部 {all.length} 笔 · 供应商 {all.filter((x) => x.bill).length} 笔
        </span>
      </Title>
      <div className="bar">
        <span>2030年6月　松岸文具　云桥店</span>
        <select
          className="crease-control"
          aria-label="对账状态"
          value={filter}
          onChange={(e) => {
            complete(false);
            setFilter(e.target.value);
            showNotes(false);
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
            complete(false);
            search(e.target.value);
            showNotes(false);
          }}
        />
        <div className="push">
          <Button
            size="sm"
            variant="secondary"
            disabled={!pending.length || (pending.length === 1 && selected?.pending)}
            onClick={() => jump(-1)}
          >
            <ArrowUp />
            上一处
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={!pending.length || (pending.length === 1 && selected?.pending)}
            onClick={() => jump(1)}
          >
            <ArrowDown />
            下一处
          </Button>
        </div>
      </div>
      {compact && (
        <div className="pair labels">
          <strong>内部明细</strong>
          <strong>供应商账单</strong>
        </div>
      )}
      <Table>
        <thead>
          <tr>
            <th colSpan={4}>内部明细</th>
            <th rowSpan={2}>核对结果</th>
            <th colSpan={4}>供应商账单</th>
          </tr>
          <tr>
            {["日期", "单号", "费用项", "金额（元）", "日期", "账单号", "费用项", "金额（元）"].map(
              (s, i) => (
                <th key={i}>{s}</th>
              ),
            )}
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
                if (e.nativeEvent.isComposing) return;
                if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                  e.preventDefault();
                  const next = rows[i + (e.key === "ArrowDown" ? 1 : -1)];
                  if (next) select(next.id);
                }
              }}
            >
              {compact ? (
                <td colSpan={9}>
                  <div className="pair">
                    <strong>
                      {r.date} {r.type}
                    </strong>
                    <span>
                      {r.delta
                        ? "多计 " + money(r.delta) + (r.state === "已标记" ? " · 已标记" : "")
                        : r.state}
                    </span>
                    <span>
                      {r.id}　{money(r.amount)}
                    </span>
                    <span>{r.bill ? r.bill.id + "　" + money(r.bill.amount) : "暂无账单"}</span>
                  </div>
                </td>
              ) : (
                <>
                  <td>{r.date}</td>
                  <td>{r.id}</td>
                  <td>{r.type}</td>
                  <td>{money(r.amount)}</td>
                  <td>
                    {r.state === "一致" ? (
                      <Link2 size={16} aria-label="一致" />
                    ) : r.state === "差异" ? (
                      "+" + money(r.delta)
                    ) : r.delta ? (
                      r.state + " +" + money(r.delta)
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
                        variant="secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          setId(r.id);
                          showNotes(false);
                          requestAnimationFrame(() =>
                            root.current?.querySelector<HTMLSelectElement>("[name=bill]")?.focus(),
                          );
                        }}
                      >
                        匹配
                      </Button>
                    </td>
                  )}
                </>
              )}
            </tr>
          ))}
        </tbody>
      </Table>
      {!selected ? (
        <div className="dock" tabIndex={-1}>
          {completed
            ? "当前范围已完成 · 全单剩余 " + all.filter((r) => r.pending).length + " 处"
            : "没有匹配的明细"}
          <Button variant="secondary" onClick={reset}>
            清除条件
          </Button>
        </div>
      ) : (
        <div className="dock" tabIndex={-1}>
          {!pending.length && (
            <strong>{all.some((r) => r.pending) ? "范围内无待处理项" : "全单已处理"}</strong>
          )}
          <div className="summary">
            <strong>{selected.delta ? "差异处理" : selected.state}</strong>
            {selected.id} ↔ {selected.bill?.id ?? "待匹配"}
            <span className="push">
              {selected.delta ? "账单多计 " + money(selected.delta) : money(selected.amount)} 元
            </span>
          </div>
          {!!selected.delta && (
            <>
              <label>
                差异原因
                <select
                  className="crease-control"
                  disabled={marked}
                  value={reason}
                  onChange={(e) => describe(e.target.value)}
                >
                  <option>计费单价不一致</option>
                  <option>数量不一致</option>
                  <option>重复计费</option>
                  <option>其他</option>
                </select>
              </label>
              {compact && (
                <Button variant="secondary" aria-expanded={notes} onClick={() => showNotes(!notes)}>
                  备注
                </Button>
              )}
              {(!compact || notes) && (
                <Input
                  aria-label="差异备注"
                  readOnly={marked}
                  value={note}
                  onChange={(e) => write(e.target.value)}
                  placeholder="待核实仓储单价"
                />
              )}
              <Button data-write="" onClick={resolve}>
                {marked ? "撤销标记" : "标记差异"}
              </Button>
            </>
          )}
          {selected.delta === null && (
            <>
              <label>
                补录账单
                <select
                  className="crease-control"
                  name="bill"
                  value={candidate}
                  onChange={(e) => choose(e.target.value)}
                >
                  <option value="">请选择账单</option>
                  <option value={supplement.id}>S06 · 06-06 包装费 {money(supplement.amount)} 元</option>
                </select>
              </label>
              {candidate && <span>候选差额 {money(supplement.amount - selected.amount)} 元</span>}
              <Button disabled={candidate !== supplement.id} data-write="" onClick={resolve}>
                确认匹配
              </Button>
            </>
          )}
          {selected.state === "已匹配" && (
            <Button variant="secondary" data-write="" onClick={resolve}>
              取消匹配
            </Button>
          )}
        </div>
      )}
    </main>
  );
}
