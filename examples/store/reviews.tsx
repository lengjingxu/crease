import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Frame, Action, useScene, focusRow } from "./shared";
import { workMinutes, storeName } from "./operations";
import before from "./photos/before.jpg";
import after from "./photos/after.jpg";
import shelf from "./photos/shelf.jpg";

export function ClockReview() {
  const { frame, data, report, fail } = useScene("clock-review");
  const { cases } = data.attendance;
  const [rows, save] = useState(() =>
    cases.map((c) => ({
      ...c,
      start: c.in ?? "",
      end: c.draftOut ?? c.out ?? "",
      note: c.draftNote ?? "",
      result: "",
      reason: "",
    })),
  );
  const [index, pick] = useState(0),
    [word, search] = useState(""),
    [returning, toggle] = useState(false);
  const c = rows[index];
  const visible = rows.filter((x) => ("店员" + x.person).includes(word.trim()));
  const mins = workMinutes(c.start, c.end);
  const left = rows.filter((r) => !r.result).length;
  function update(patch: Partial<Pick<typeof c, "start" | "end" | "note" | "reason" | "result" | "status">>) {
    save(rows.map((x) => (x === c ? { ...x, ...patch } : x)));
    fail("");
  }
  function select(i: number) {
    pick(i);
    toggle(false);
    fail("");
  }
  function confirm() {
    const msg = returning
      ? !c.reason.trim()
        ? "请填写退回原因"
        : ""
      : !c.start || !c.end || !(mins > 0)
        ? "请核对上下班时间"
        : !c.note.trim()
          ? "请填写修正说明"
          : "";
    if (msg) {
      fail(msg);
      focusRow(returning ? "clock-reason" : !c.start ? "start" : !c.end || mins <= 0 ? "end" : "clock-note");
      return;
    }
    const result = returning ? "已退回" : "已修正";
    update(returning ? { status: "待说明", reason: c.reason } : { result });
    const next = returning ? undefined : visible.find((r) => r !== c && !r.result);
    select(next ? rows.indexOf(next) : index);
    focusRow("clock-person-" + (next ?? c).person);
    report(
      returning ? "request-note" : "correct",
      c.person,
      "店员" + c.person + result + " · 待核 " + (left - Number(!returning)) + " 人",
      () => {
        save((now) => now.map((v) => (v.person === c.person ? c : v)));
        search(word);
        select(index);
        focusRow("clock-person-" + c.person);
      },
      c,
    );
  }
  return (
    <Frame
      frame={frame}
      title="考勤异常核查"
      badge={"待核 " + left + " 人"}
      tools="2030/06/19 周三 · 云湾区 · 云桥店"
      back={() => {
        toggle(false);
        fail("");
        focusRow("clock-person-" + c.person);
      }}
    >
      <div className="op-columns queue">
        <section>
          <h2>异常人员</h2>
          <Input
            type="search"
            placeholder="搜索人员"
            aria-label="搜索人员"
            value={word}
            onChange={(e) => {
              const q = e.target.value;
              search(q);
              const i = rows.findIndex((r) => ("店员" + r.person).includes(q.trim()));
              if (i >= 0) select(i);
            }}
          />
          {visible.map((r) => (
            <Action
              className="op-item"
              key={r.person}
              id={"clock-person-" + r.person}
              aria-pressed={c === r}
              onClick={() => {
                select(rows.indexOf(r));
                focusRow("clock-detail");
              }}
            >
              店员{r.person}
              <span>{!r.in || !r.out ? "缺卡" : "迟到 " + workMinutes("08:00", r.in) + " 分钟"}</span>
              <span>{r.result || r.status}</span>
            </Action>
          ))}
          {!visible.length ? <p>没有匹配人员</p> : <p className="subtle">原始异常 · 缺卡 2 人 · 迟到 1 人</p>}
        </section>
        {visible.length > 0 && (
          <section className="op-detail">
            <div className="op-line">
              <h2 tabIndex={-1} id="clock-detail">
                店员{c.person} · 早班
              </h2>
              {[-1, 1].map((d) => (
                <Action
                  key={d}
                  disabled={!visible[visible.indexOf(c) + d]}
                  onClick={() => select(rows.indexOf(visible[visible.indexOf(c) + d]))}
                >
                  {d < 0 ? "上一人" : "下一人"}
                </Action>
              ))}
            </div>
            <div className="punch">
              计划班次 <b>08:00</b>
              <i />
              <b>16:00</b>
            </div>
            <div className="punch">
              实际打卡 <b>{c.in ?? "缺上班卡"}</b>
              <i />
              <b>{c.out ?? "缺下班卡"}</b>
            </div>
            <h3>补卡依据</h3>
            <p>{c.verified ? c.handover + " 完成交接 · 店长已核对" : "暂无有效依据 · 等待本人说明"}</p>
            {returning ? (
              <label>
                退回原因
                <Input
                  id="clock-reason"
                  autoFocus
                  value={c.reason}
                  onChange={(e) => update({ reason: e.target.value })}
                />
              </label>
            ) : (
              <>
                <div className="op-line">
                  {(["start", "end"] as const).map((key, i) => (
                    <label key={key}>
                      {i ? "下班" : "上班"}
                      <Input
                        type="time"
                        id={key}
                        value={c[key]}
                        disabled={!!c.result || !c.verified}
                        onChange={(e) => update({ [key]: e.target.value })}
                      />
                    </label>
                  ))}
                </div>
                <p>
                  核定工时　{!c.result && "待核"}
                  {c.verified &&
                    mins > 0 &&
                    (c.result ? "已核 " : " → ") + (mins / 60).toFixed(2).replace(/\.00$/, "") + " 小时"}
                </p>
                <label>
                  修正说明
                  <Input
                    id="clock-note"
                    disabled={!c.verified || !!c.result}
                    value={c.note}
                    onChange={(e) => update({ note: e.target.value })}
                  />
                </label>
                {c.reason && <p>退回原因 · {c.reason}</p>}
              </>
            )}
            {!c.result && (
              <div className="op-actions">
                <Action
                  onClick={() => {
                    toggle(!returning);
                    fail("");
                  }}
                >
                  {returning ? "取消" : "退回说明"}
                </Action>
                <Button data-write="" disabled={!returning && !c.verified} onClick={confirm}>
                  {returning ? "确认退回" : "确认修正"}
                </Button>
              </div>
            )}
          </section>
        )}
      </div>
    </Frame>
  );
}

export function VisitReview() {
  const { frame, data, report, fail } = useScene("visit-review");
  const [rows, save] = useState(data.inspection);
  const [index, pick] = useState(0),
    [zoom, enlarge] = useState<number | null>(null);
  const r = rows[index],
    pending = rows.filter((v) => v.status === "待复查");
  const evidence: Record<string, string> = {
    "Q1-前-纸箱3个": before,
    "Q1-后-纸箱0个": after,
    "Q2-前-缺价签": shelf,
  };
  const photos = [r.before, r.after].map((key) => (key?.startsWith(r.id + "-") ? evidence[key] : null));
  const complete = photos.every(Boolean);
  const ref = useRef<HTMLTextAreaElement>(null);
  function select(i: number) {
    pick(i);
    fail("");
  }
  function finish(ok: boolean) {
    if (ok && !complete) return fail("缺少整改后照片");
    if (!ok && !r.returnNote.trim()) {
      fail("请填写补证要求");
      ref.current?.focus();
      return;
    }
    const status = ok ? "已通过" : "已退回";
    save(rows.map((v) => (v === r ? { ...v, status } : v)));
    const next = pending.find((v) => v !== r);
    if (next) select(rows.indexOf(next));
    report(
      ok ? "approve" : "return",
      r.id,
      r.issue + status + " · 余 " + (pending.length - 1) + " 项",
      () => {
        save((now) => now.map((v) => (v.id === r.id ? r : v)));
        select(index);
      },
      r.returnNote,
    );
    focusRow("visit-title");
  }
  const caption = ["整改前", "整改后"];
  return (
    <Frame
      frame={frame}
      title="巡店复查"
      badge={"待复查 " + pending.length}
      tools={
        <>
          <Action disabled={!index} onClick={() => select(index - 1)}>
            上一项
          </Action>
          {index + 1} / {rows.length}
          <Action disabled={index === rows.length - 1} onClick={() => select(index + 1)}>
            下一项
          </Action>
        </>
      }
    >
      <div className="op-columns visit-grid">
        <section>
          <h2 tabIndex={-1} id="visit-title">
            {storeName(r.store, data)} · {r.issue} <span className="crease-ink crease-tag">{r.status}</span>
          </h2>
          <p className="subtle">云湾区 · 夏日陈列</p>
          <div className="pair">
            {photos.map((pic, i) =>
              pic ? (
                <button className="photo" key={pic} aria-label={"放大" + caption[i]} onClick={() => enlarge(i)}>
                  <img src={pic} alt={r.issue + caption[i]} />
                  <span>{caption[i]}　⤢</span>
                </button>
              ) : (
                <p className="loss" key={i}>
                  缺少{caption[i]}照片，需退回补证
                </p>
              ),
            )}
          </div>
        </section>
        <section className="op-detail">
          <dl>
            {[
              ["检查项", r.criterion],
              ["责任人", "店员" + r.owner],
              ["整改期限", r.due],
              ["补证时间", r.submitted],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v.includes("T") ? v.slice(5, 16).replace("-", "/").replace("T", " ") : v}</dd>
              </div>
            ))}
          </dl>
          <textarea
            ref={ref}
            aria-label="补证要求"
            placeholder="退回时填写补证要求"
            value={r.returnNote}
            disabled={r.status !== "待复查"}
            onChange={(e) => {
              fail("");
              save(rows.map((v) => (v === r ? { ...r, returnNote: e.target.value } : v)));
            }}
          />
          {r.status === "待复查" && (
            <div className="op-actions">
              <Action data-write="" onClick={() => finish(false)}>
                退回补证
              </Action>
              <Button data-write="" disabled={!complete} onClick={() => finish(true)}>
                复查通过
              </Button>
            </div>
          )}
        </section>
      </div>
      <Dialog
        open={zoom !== null}
        onOpenChange={(v) => {
          if (!v) enlarge(null);
        }}
      >
        <DialogContent className="sm:max-w-[94vw]">
          <DialogTitle>
            {r.issue} · {caption[zoom ?? 0]}
          </DialogTitle>
          <DialogDescription>{r.criterion}</DialogDescription>
          {zoom !== null && <img className="max-h-[65dvh] mx-auto" src={photos[zoom]!} alt={caption[zoom]} />}
          {complete && <Action onClick={() => enlarge(zoom === 0 ? 1 : 0)}>切换对照</Action>}
        </DialogContent>
      </Dialog>
    </Frame>
  );
}
