import { Feedback, useNotice } from "./feedback";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table } from "@/components/ui/table";
import { coverage, dates, people, plan, shifts, changeShift, type Shift } from "./data";
import { Title } from "./title";

import type { ScheduleState } from "./regional";
const short = (date: string) => date.slice(5).replace("-", "/");
const days = Array.from("一二三四五六日", (s) => "周" + s);
export function Roster({ schedule }: { schedule: ScheduleState }) {
  const [week, setWeek] = useState(0);
  const { plans, save, move } = schedule;
  const support = week === 0 && move?.store === "Y" ? move : undefined;
  const statsFor = (g: Shift[][]) =>
    coverage(
      support ? [...g, ["休", "休", "休", "休", support.period === "early" ? "早班" : "晚班", "休", "休"]] : g,
    );
  const [word, find] = useState("");
  const [person, setPerson] = useState(8);
  const [day, setDay] = useState(4);
  const [other, pick] = useState("");
  const [notice, setNotice] = useNotice();
  const [editing, open] = useState(false);
  const root = useRef<HTMLElement>(null);
  const { grid, undo } = plans[week] ?? { grid: plan(week), undo: [] };
  const stats = statsFor(grid);
  const range = dates(week);
  const current = grid[person][day];
  const gap = stats[day].gaps;
  const needed = gap[0] ? "早班" : gap[1] ? "晚班" : null;
  const available = people.filter((_, i) => grid[i][day] === "休");
  const candidates = people.filter((_, i) => grid[i][day] !== current);
  const visible = people.filter((name) => name.includes(word.trim()));
  function switchWeek(n: number) {
    setWeek(n);
    pick("");
    setNotice(undefined);
    open(false);
    setDay(4);
  }
  function select(i: number, d: number) {
    setPerson(i);
    setDay(d);
    pick("");
    open(false);
  }
  function edit(shift: Shift, swap?: number) {
    if (shift === current) return;

    pick("");
    open(false);
    const next = changeShift(grid, day, person, shift, swap);
    save({ ...plans, [week]: { grid: next, undo: [...undo, grid] } });
    setNotice({
      text:
        people[person] +
        (swap === undefined
          ? (current === "休" && shift === needed ? " 已补" : " 已改为") + shift
          : " 与" + people[swap] + " 已调班") +
        " · 缺 " +
        statsFor(next)[day].gap,
      undo: () => {
        save({ ...plans, [week]: { grid, undo } });
        setDay(day);
        setPerson(person);
        find(word);
        pick("");
        open(false);
        setNotice({ text: "已撤销上次排班" });
        focus(person, day);
      },
    });
    focus(person, day);
  }
  function revert() {
    save({ ...plans, [week]: { grid: undo.at(-1)!, undo: undo.slice(0, -1) } });
    pick("");
    open(false);
    setNotice({ text: "已撤销上次排班" });
    focus(person, day);
  }
  function focus(i: number, d: number) {
    requestAnimationFrame(() =>
      root.current?.querySelector<HTMLButtonElement>("#cell-" + i + "-" + d)?.focus(),
    );
  }
  return (
    <main
      className="roster"
      ref={root}
      onKeyDown={(e) => {
        if (editing && e.key === "Escape" && !e.nativeEvent.isComposing) {
          open(false);
          focus(person, day);
        }
      }}
    >
      <Title title="门店周排班" badge={"缺口 " + stats.reduce((n, x) => n + x.gap, 0) + " 人次"}>
        <div className="push">
          <Button size="sm" variant="secondary" onClick={() => switchWeek(week - 1)}>
            上一周
          </Button>
          <span>
            {range[0].replaceAll("-", ".")} –{" "}
            {range[6].slice(range[0].slice(0, 4) === range[6].slice(0, 4) ? 5 : 0).replaceAll("-", ".")}
          </span>
          <Button size="sm" variant="secondary" onClick={() => switchWeek(week + 1)}>
            下一周
          </Button>
        </div>
      </Title>
      <div className="bar">
        <strong>云桥店{support && " · 周五借入店员" + support.person}</strong>
        <Input
          type="search"
          placeholder="搜索店员"
          aria-label="搜索店员"
          value={word}
          onChange={(e) => {
            const q = e.target.value;
            find(q);
            const i = people.findIndex((name) => name.includes(q.trim()));
            if (i >= 0 && !people[person].includes(q.trim())) select(i, day);
          }}
        />
        <Button
          size="sm"
          variant="secondary"
          disabled={!undo.length || !!notice?.undo}
          data-write=""
          onClick={revert}
        >
          撤销
        </Button>
        <div className="push legend">
          <span className="crease-tag" data-shift="早班">
            早班 08:00–16:00
          </span>
          <span className="crease-tag" data-shift="晚班">
            晚班 14:00–22:00
          </span>
          <span className="crease-tag" data-shift="休">
            休
          </span>
        </div>
      </div>
      <select
        className="day-picker crease-control"
        aria-label="选择排班日期"
        value={day}
        onChange={(e) => select(person, Number(e.target.value))}
      >
        {days.map((d, j) => (
          <option value={j} key={j}>
            {d} {short(range[j])} · 需求 {stats[j].need} / 已排 {stats[j].total} / 缺 {stats[j].gap}
          </option>
        ))}
      </select>
      <Table>
        <thead>
          <tr>
            <th>人员</th>
            {range.map((d, j) => (
              <th data-day={day === j} key={d} data-gap={!!stats[j].gap}>
                {days[j]} {short(d)}
              </th>
            ))}
          </tr>
          {(["need", "total", "gap"] as const).map((k, i) => (
            <tr key={k}>
              <th>{["需求", "已排", "缺口"][i]}</th>
              {stats.map((x, j) => (
                <td data-day={day === j} key={j} data-gap={k === "gap" && x.gap > 0}>
                  {x[k]}
                </td>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {visible.map((name, row) => {
            const i = people.indexOf(name);
            return (
              <tr key={name}>
                <th>{name}</th>
                {grid[i].map((shift, j) => (
                  <td key={j} data-day={day === j}>
                    <button
                      className="crease-control"
                      id={"cell-" + i + "-" + j}
                      data-shift={shift}
                      aria-pressed={i === person && day === j}
                      aria-label={name + days[j] + shift}
                      tabIndex={i === person && day === j ? 0 : -1}
                      onClick={() => {
                        select(i, j);
                        open(true);
                        requestAnimationFrame(() =>
                          root.current
                            ?.querySelector<HTMLButtonElement>(".changes button:not(:disabled)")
                            ?.focus(),
                        );
                      }}
                      onKeyDown={(e) => {
                        if (e.nativeEvent.isComposing) return;
                        const n = (
                          {
                            ArrowLeft: [row, j - 1],
                            ArrowRight: [row, j + 1],
                            ArrowUp: [row - 1, j],
                            ArrowDown: [row + 1, j],
                          } as Record<string, number[]>
                        )[e.key];
                        if (n) {
                          e.preventDefault();
                          if (visible[n[0]] && days[n[1]]) {
                            const next = people.indexOf(visible[n[0]]);
                            select(next, n[1]);
                            focus(next, n[1]);
                          }
                        }
                      }}
                    >
                      {shift}
                      <span className="hours">
                        {shift === "早班" ? "08:00–16:00" : shift === "晚班" ? "14:00–22:00" : "—"}
                      </span>
                    </button>
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </Table>
      {!visible.length ? (
        <div className="dock">
          未找到店员
          <Button variant="secondary" onClick={() => find("")}>
            显示全部
          </Button>
        </div>
      ) : (
        <div className="dock">
          <Feedback {...{ notice, setNotice }} />
          {!editing && (!notice || !!needed) && (
            <div className="summary">
              <strong>
                {days[day]} {short(range[day])}
              </strong>
              <span data-gap={!!needed}>
                {needed
                  ? ["早班", "晚班"]
                      .map((s, i) => (gap[i] ? s + "缺 " + gap[i] + " 人" : ""))
                      .filter(Boolean)
                      .join(" · ")
                  : "班次已排满"}
              </span>

              {needed && (
                <>
                  <label className="push">
                    <span className="hint">补班候选</span>
                    <select
                      className="crease-control"
                      aria-label="补班候选"
                      value={current === "休" ? people[person] : ""}
                      onChange={(e) => {
                        find("");
                        select(people.indexOf(e.target.value), day);
                      }}
                    >
                      <option value="" disabled>
                        选择休息人员
                      </option>
                      {available.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <Button
                    data-write=""
                    disabled={current !== "休"}
                    onClick={() => {
                      if (current === "休") edit(needed);
                    }}
                  >
                    补{needed}
                  </Button>
                </>
              )}
            </div>
          )}
          {editing && (
            <div className="changes">
              <strong>{people[person]}</strong>
              {shifts.map((s) => (
                <Button
                  size="sm"
                  variant="secondary"
                  key={s}
                  aria-pressed={current === s}
                  disabled={current === s}
                  data-write=""
                  onClick={() => edit(s)}
                >
                  {s}
                </Button>
              ))}
              <label className="push">
                调班对象
                <select className="crease-control" value={other} onChange={(e) => pick(e.target.value)}>
                  <option value="">选择店员</option>
                  {candidates.map((name) => (
                    <option key={name} value={name}>
                      {name} · {grid[people.indexOf(name)][day]}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                size="sm"
                variant="secondary"
                data-write=""
                disabled={!other}
                onClick={() => {
                  const i = people.indexOf(other);
                  edit(grid[i][day], i);
                }}
              >
                交换班次
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  open(false);
                  focus(person, day);
                }}
              >
                收起
              </Button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
