import { useState, useRef, useContext } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { withBusy } from "./timing";
import { plan } from "./data";
import { useBreakpoint } from "./feedback";
import { StoreContext, Action, Frame, useScene, focusRow } from "./shared";
import {
  region,
  shortage,
  validate,
  shiftName,
  storeName,
  type Selection,
  type Schedule,
  type Period,
} from "./operations";

export function useSchedule() {
  const { data } = useContext(StoreContext);
  const [plans, setPlans] = useState<Record<number, Schedule>>({});
  const [move, setMove] = useState<Selection>();
  const [version, tick] = useState(0);
  const [origin, setOrigin] = useState(false);
  const [preview, show] = useState<Selection | undefined>(() =>
    matchMedia("(max-width:720px)").matches
      ? undefined
      : { store: data.transfer.target, period: "early", person: "21", date: data.transfer.date, version: 0 },
  );
  const grid = plans[0]?.grid ?? plan(0);
  const rows = region(data, grid, move);
  function save(next: typeof plans) {
    setPlans(next);
    if (next[0] !== plans[0]) tick((v) => v + 1);
  }
  function select(store: string, period: Period, person = "21") {
    show({ store, period, person, version, date: data.transfer.date });
  }
  function commit(next?: Selection) {
    setMove(next);
    show(undefined);
    tick((v) => v + 1);
  }
  return { origin, setOrigin, plans, save, move, commit, rows, grid, version, preview, select, show };
}
export type ScheduleState = ReturnType<typeof useSchedule>;
const cellId = (s: string, p: string) => "coverage-" + s + p;
export function AreaShifts({ schedule: s }: { schedule: ScheduleState }) {
  const { frame, data, fail, report } = useScene("area-shifts");
  const mobile = useBreakpoint("(max-width:720px)");
  const [queue, setQueue] = useState(false);
  const opener = useRef("");
  const { origin, setOrigin } = s;
  const sel = s.preview;
  const row = s.rows.find((x) => x.store === sel?.store && x.period === sel.period);
  const gaps = s.rows.filter((x) => x.gap);
  const count = shortage(s.rows);
  const name = (id: string) => storeName(id, data);
  function open(store: string, period: Period, person?: string) {
    opener.current = document.activeElement?.id ?? "";
    s.select(store, period, person);
    fail("");
    if (mobile) focusRow("area-detail");
  }
  function cancel() {
    if (!sel) return;
    s.show(undefined);
    fail("");
    if (origin) {
      location.hash = "store-guide";
      setOrigin(false);
    } else
      focusRow(
        opener.current.includes("coverage-") && (!queue || opener.current.startsWith("gap-"))
          ? opener.current
          : (queue ? "gap-" : "") + cellId(sel.store, sel.period),
      );
  }
  function reason(person: string) {
    return sel ? validate(data, s.grid, s.move, { ...sel, person }, s.version) : "";
  }
  const source = data.transfer.candidates.find((p) => p.person === sel?.person);
  const ready = sel && source && !reason(sel.person);
  function confirm() {
    if (!sel) return;
    const error = reason(sel.person);
    if (error) return fail(error);
    s.commit(sel);
    setOrigin(false);
    report(
      "transfer",
      sel.person,
      "店员" + sel.person + " 已调入" + name(sel.store) + " · 余 " + (count - 1) + " 人次",
      () => {
        s.commit();
      },
      sel,
    );
    focusRow("region-result");
  }
  const gapList = (
    <>
      <h3>待补班次</h3>
      {!gaps.length && <p>全部班次已覆盖</p>}
      {gaps.map((g) => (
        <Action
          key={g.store + g.period}
          id={"gap-" + cellId(g.store, g.period)}
          className="op-item"
          aria-pressed={sel?.store === g.store && sel.period === g.period}
          onClick={() => open(g.store, g.period)}
        >
          {name(g.store)} · {shiftName[g.period]}{" "}
          <span>
            已排 {g.count}/{g.need}
          </span>
          <strong>缺 {g.gap} 人 ›</strong>
        </Action>
      ))}
    </>
  );
  const people = sel && (
    <>
      <h3>调入人选</h3>
      {data.transfer.candidates.map((p) => {
        const rule = reason(p.person);
        return (
          <label key={p.person} className="person-choice" data-disabled={!!rule}>
            <input
              type="radio"
              name="candidate"
              value={p.person}
              disabled={!!rule}
              checked={sel.person === p.person && !rule}
              onChange={() => open(sel.store, sel.period, p.person)}
            />
            店员{p.person}
            <span>{name(p.store)}</span>
            <span>{rule || "可调"}</span>
          </label>
        );
      })}
    </>
  );
  const details = sel && row && (
    <section className="op-detail">
      <div className="op-line">
        {mobile && <Action onClick={cancel}>‹ 返回</Action>}
        <h2 tabIndex={-1} id="area-detail">
          {name(sel.store)} · {shiftName[sel.period]}
        </h2>
        <span>
          需求 {row.need} 人，已排 {row.count} 人
        </span>
      </div>
      {sel.version !== s.version ? (
        <>
          <p role="alert">排班已更新，原预览已失效</p>
          <Action onClick={() => open(sel.store, sel.period)}>重新预览</Action>
        </>
      ) : (
        <>
          {(!queue || mobile) && people}
          {queue && (
            <>
              <h3>人选时间轴</h3>
              <div className="timeline">
                <p>08:00–16:00　店员21 · 早班</p>
                <p className="loss">14:00–16:00　店员22 · 早晚班冲突</p>
                <p>14:00–22:00　店员22 · 晚班</p>
              </div>
            </>
          )}
          {ready ? (
            <>
              <h3>调班预览</h3>
              <p>
                店员{sel.person} · 可调全程 {data.shifts[sel.period].join("–")}
              </p>
              <div className="comparison">
                {[source.store, row.store].map((id) => {
                  const n = s.rows.find((x) => x.store === id && x.period === row.period)!.count;
                  return (
                    <p key={id}>
                      {name(id)}
                      <strong>
                        {n} → {n + (row.store === id ? 1 : -1)}
                      </strong>
                    </p>
                  );
                })}
                <p>
                  区域缺口
                  <strong>
                    {count} → {count - 1}
                  </strong>
                </p>
              </div>
            </>
          ) : (
            <p>暂无可调人选，请核对班次或查看其他缺口。</p>
          )}
        </>
      )}
      <div className="op-actions">
        <Action onClick={cancel}>取消</Action>
        <Button data-write="" disabled={!ready} onClick={confirm}>
          确认调班
        </Button>
      </div>
    </section>
  );
  return (
    <Frame
      frame={frame}
      title="区域调班"
      badge={"缺口 " + count + " 人次"}
      back={cancel}
      tools={
        <>
          <span>云湾区 · 2030/06/21 周五</span>
          {["矩阵", "队列"].map((n, i) => (
            <Action key={n} aria-pressed={queue === !!i} onClick={() => setQueue(!!i)}>
              {n}
            </Action>
          ))}
        </>
      }
    >
      <div className={"op-columns " + (queue ? "queue" : "")}>
        {(!mobile || !sel) && (
          <section>
            {!queue && (
              <>
                <h2>门店覆盖</h2>
                <p className="subtle">已排 / 需求　早班 08:00–16:00　晚班 14:00–22:00</p>
                <table className="coverage">
                  <thead>
                    <tr>
                      <th>门店</th>
                      <th>早班</th>
                      <th>晚班</th>
                      <th>早班状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.transfer.coverage.map(({ store }) => {
                      const cells = s.rows.filter((x) => x.store === store),
                        delta = cells[0].count - cells[0].need;
                      return (
                        <tr key={store} data-selected={sel?.store === store}>
                          <th>{name(store)}</th>
                          {cells.map((c) => (
                            <td key={c.period}>
                              <Action
                                id={cellId(store, c.period)}
                                aria-label={
                                  name(store) + shiftName[c.period] + " 已排" + c.count + " 需求" + c.need
                                }
                                disabled={!c.gap}
                                onKeyDown={(e) => {
                                  if (["ArrowUp", "ArrowDown"].includes(e.key)) {
                                    e.preventDefault();
                                    const n = gaps.indexOf(c);
                                    const t =
                                      gaps[(n + (e.key === "ArrowDown" ? 1 : -1) + gaps.length) % gaps.length];
                                    focusRow(cellId(t.store, t.period));
                                  }
                                }}
                                onClick={() => open(store, c.period)}
                              >
                                {c.count} / {c.need}
                              </Action>
                            </td>
                          ))}
                          <td className={delta < 0 ? "loss" : delta > 0 ? "gain" : ""}>
                            {delta ? (delta > 0 ? "余 " : "缺 ") + Math.abs(delta) + " 人" : "满员"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="subtle">各店缺口单独计算，余量不抵扣</p>
              </>
            )}
            {gapList}
            {queue && !mobile && people}
          </section>
        )}
        {details || (
          <section id="region-result" tabIndex={-1}>
            <h2>{s.move ? "调班已完成" : count ? "选择待补班次" : "已补齐"}</h2>
            {s.move && (
              <p>
                店员{s.move.person} · 松岸店 → {name(s.move.store)}　{shiftName[s.move.period]}
              </p>
            )}
            <p>剩余 {count} 人次</p>
            {gaps.map((g) => (
              <p key={g.store + g.period}>
                {name(g.store)} · {shiftName[g.period]} 缺 {g.gap} 人
              </p>
            ))}
          </section>
        )}
      </div>
    </Frame>
  );
}

export function StoreGuide({ schedule: s }: { schedule: ScheduleState }) {
  const { data, frame, fail } = useScene("store-guide");
  const [text, type] = useState("");
  const [question, ask] = useState(data.assistant.question);
  const [answer, set] = useState({ version: s.version, rows: s.rows });
  const [busy, spin] = useState(false);
  const [pending, wait] = useState(false);
  const [fault, simulate] = useState(false);
  const token = useRef(0);
  const [detail, expand] = useState("");
  const old = answer.version !== s.version;
  const gaps = answer.rows.filter((r) => r.period === "early" && r.gap);
  const sourceCount = answer.rows.find((r) => r.store === "S" && r.period === "early")!.count;
  const next = gaps.find(
    (g) =>
      !validate(
        data,
        s.grid,
        s.move,
        { store: g.store, period: g.period, date: data.transfer.date, version: answer.version, person: "21" },
        s.version,
      ),
  );
  async function query(q: string) {
    if (!q.trim() || pending) return;
    const id = ++token.current;
    wait(true);
    ask(q);
    fail("");
    expand("");
    const snapshot = { version: s.version, rows: s.rows };
    const broken = fault;
    simulate(false);
    const replies: typeof s.rows = [];
    // Each simulated store reply is cancellable. No remote AI request is made.
    await withBusy(
      async () => {
        for (const store of data.transfer.coverage) {
          if (id !== token.current) break;
          await new Promise((r) => setTimeout(r, 210));
          if (broken && store === data.transfer.coverage.at(-1)) break;
          replies.push(...snapshot.rows.filter((row) => row.store === store.store));
        }
      },
      (v) => {
        if (id === token.current) spin(v);
      },
    );
    if (id !== token.current) return;
    wait(false);
    if (broken) return fail("仅查到 " + new Set(replies.map((r) => r.store)).size + " 家，未完成查询");
    if (
      !/^(云湾区)?(明早|明天早班|早班)(哪些门店缺人|哪些店缺人|缺口|缺几人|缺人|缺多少人|哪里缺人)[?？]?$/.test(
        q.trim(),
      )
    )
      return fail("样例仅支持查询明早缺人的门店，请修改问题");
    set({ ...snapshot, rows: replies });
    if (text.trim() === q.trim()) type("");
  }
  function handoff(id: string) {
    if (old || pending || frame.error) return;
    s.setOrigin(true);
    s.select(id, "early");
    location.hash = "area-shifts";
  }
  return (
    <Frame
      frame={frame}
      title="督导助手"
      badge="云湾区"
      tools={
        <Action onClick={() => simulate(!fault)} aria-pressed={fault} disabled={pending}>
          模拟下次失败
        </Action>
      }
    >
      <section className="conversation" aria-label="督导助手问答">
        <p className="subtle">2030年6月20日 周四</p>
        <p className="question">{question}</p>
        <h3>督导助手</h3>
        {pending ? (
          <div role="status">
            {busy && "正在查询门店…"}
            <Action
              onClick={() => {
                token.current++;
                wait(false);
                spin(false);
                fail("已取消查询");
              }}
            >
              取消查询
            </Action>
          </div>
        ) : frame.error ? (
          <div className="op-line">
            <Action onClick={() => query(question)}>重试</Action>
            <Action onClick={() => query(data.assistant.question)}>查明早缺口</Action>
          </div>
        ) : (
          <>
            <h2 role="status">
              {gaps.length ? "早班缺 " + shortage(gaps) + " 人 · " + gaps.length + " 家门店" : "早班人手充足"}
            </h2>
            <p>云湾区 · 06/21 周五 · 早班 08:00–16:00</p>
            <p className="subtle">已查 {data.transfer.coverage.length} 家门店</p>
            {gaps.map((r) => (
              <div key={r.store}>
                <Action
                  className="op-item"
                  aria-expanded={detail === r.store}
                  onClick={() => expand(detail === r.store ? "" : r.store)}
                >
                  {storeName(r.store, data)}
                  <span>
                    已排 {r.count} / 需求 {r.need}
                  </span>
                  <span>缺 {r.gap} 人 ›</span>
                </Action>
                {detail === r.store && (
                  <p>
                    早班 · {r.gap} 人次缺口{" "}
                    <Action disabled={old} onClick={() => handoff(r.store)}>
                      查看调入人选
                    </Action>
                  </p>
                )}
              </div>
            ))}
            <div className="op-line subtle">
              来源：{data.assistant.source} · {data.asOf.slice(5, 16).replace("-", "/").replace("T", " ")} · v
              {answer.version + 1}
              <Action onClick={() => query(question)}>刷新</Action>
            </div>
            {old ? (
              <p role="status">
                排班已更新，当前早班缺 {shortage(s.rows.filter((r) => r.period === "early"))} 人。请刷新后预览
              </p>
            ) : next ? (
              <>
                <h3>建议调班</h3>
                <p>店员21 · 松岸店 → {storeName(next.store, data)}</p>
                <p>
                  松岸店 {sourceCount} → {sourceCount - 1}　{storeName(next.store, data)} {next.count} →{" "}
                  {next.count + 1}
                </p>
                <p className="subtle">确认前不更改排班</p>
                <Button onClick={() => handoff(next.store)}>预览调班</Button>
              </>
            ) : (
              gaps.length > 0 && <p>本班次暂无可调人选</p>
            )}
          </>
        )}
        <div className="op-actions">
          <Input
            aria-label="输入问题"
            placeholder="明早哪些门店缺人？"
            value={text}
            disabled={pending}
            onChange={(e) => type(e.target.value)}
            onKeyDown={(e) => {
              if (!e.nativeEvent.isComposing && e.key === "Enter") query(text);
            }}
          />
          <Action disabled={!text.trim() || pending} onClick={() => query(text)}>
            查询
          </Action>
        </div>
      </section>
    </Frame>
  );
}
