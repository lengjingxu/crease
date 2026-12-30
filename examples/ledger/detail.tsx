import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { money, status, today, type Project } from "./model";

export function Detail({
  result,
  remaining,
  row,
  prev,
  next,
  move,
  close,
  submit,
  draft,
  change,
  error,
}: {
  result: React.ReactNode;
  remaining: number;
  row: Project;
  prev: boolean;
  next: boolean;
  move: (step: number) => void;
  close: () => void;
  submit: () => void;
  draft: string;
  change: (s: string) => void;
  error: string;
}) {
  const state = status(row);
  const amount = row.actual === null ? "未填写" : money(row.actual) + " 元";
  const summary =
    state === "超支"
      ? money(row.actual! - row.budget) + " 元"
      : state === "逾期"
        ? (Date.parse(today) - Date.parse(row.due)) / 86400000 + " 天"
        : amount;
  return (
    <aside
      className="review"
      aria-label="项目详情"
      onKeyDown={(e) => {
        if (e.target instanceof HTMLTextAreaElement || e.nativeEvent.isComposing) return;
        if (["ArrowDown", "ArrowUp"].includes(e.key)) {
          e.preventDefault();
          move(e.key === "ArrowDown" ? 1 : -1);
        }
      }}
    >
      <div className="review-title">
        <h2 tabIndex={-1} aria-label={row.id + " " + row.name + " " + state + "，剩余 " + remaining + " 条"}>
          {row.reason ? "复核记录" : state === "逾期" || state === "超支" ? "异常复核" : "项目复核"}
        </h2>
        <span>剩余 {remaining} 条</span>
        <Button variant="ghost" aria-label="关闭详情" onClick={close}>
          <X />
          返回列表
        </Button>
      </div>
      {result}
      <div key={row.id} className="review-scroll">
        <div>{row.id}</div>
        <div className="subject">
          <h3>{row.name}</h3>
          <div className="crease-ink balance">
            {state}
            <strong>{summary}</strong>
          </div>
        </div>
        <dl>
          {Object.entries({
            预算: money(row.budget) + " 元",
            实际: amount,
            负责人: row.owner,
            进度: row.progress + "%",
            到期日: row.due,
            更新于: row.updated,
          }).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>
                {k === "进度" && <progress value={row.progress} max={100} aria-hidden="true" />}
                {v}
              </dd>
            </div>
          ))}
        </dl>
        <label htmlFor="reason">复核原因{!row.reason && <small> 必填</small>}</label>
        <Textarea
          id="reason"
          value={row.reason || draft}
          readOnly={!!row.reason}
          placeholder="补充原因"
          aria-invalid={!!error}
          aria-describedby={error ? "reason-error" : undefined}
          onChange={(e) => change(e.target.value)}
        />
        {error && (
          <p id="reason-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="review-actions">
        <Button variant="secondary" disabled={!prev} onClick={() => move(-1)}>
          <ChevronLeft />
          上一条
        </Button>
        <Button variant="secondary" disabled={!next} onClick={() => move(1)}>
          下一条
          <ChevronRight />
        </Button>
        {!row.reason && (
          <Button data-write="" key={row.id} className="col-span-2" onClick={submit}>
            处理并下一条
          </Button>
        )}
      </div>
    </aside>
  );
}
