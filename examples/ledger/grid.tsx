import { useState, type KeyboardEvent } from "react";
import { ArrowDown, ArrowUp, Ellipsis, TriangleAlert } from "lucide-react";
import { Table, TableHead, TableHeader, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  abnormal,
  columns,
  fields,
  money,
  secondary,
  status,
  type Project,
  type Field,
  type Query,
} from "./model";

type Props = {
  rows: Project[];
  current?: string;
  compact: boolean;
  mobile: boolean;
  query: Query;
  cursor: string;
  selected: Set<string>;
  select: (ids: string[], on: boolean) => void;
  sort: (f: Field) => void;
  open: (id: string, column?: string) => void;
  move: (id: string, offset: number, column: string) => void;
  claim: (r: Project) => void;
  more: (r: Project) => void;
  rename: (r: Project, name: string) => void;
  editing: string;
  edit: (id: string) => void;
};

function value(row: Project, f: Field) {
  switch (f) {
    case "budget":
    case "actual":
      return row[f] === null ? <span aria-label="未填写">—</span> : money(row[f]);
    case "progress":
      return row.progress + "%";
    case "status":
      return (
        <span className="flag crease-tag">
          {abnormal(row) && <TriangleAlert size={14} aria-hidden />}
          {status(row)}
        </span>
      );
    default:
      return row[f];
  }
}

export function Grid(p: Props) {
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);
  const shown = fields.filter((k) => !p.compact || !secondary.includes(k));
  const pending = p.rows.filter((r) => !r.reason).map((r) => r.id);
  const checked = pending.filter((id) => p.selected.has(id)).length;
  function begin(row: Project) {
    setDraft(row.name);
    setInvalid(false);
    p.edit(row.id);
  }
  function key(e: KeyboardEvent<HTMLTableRowElement>, row: Project) {
    if (
      e.nativeEvent.isComposing ||
      e.target instanceof HTMLInputElement ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    const target = e.target as HTMLElement;
    const col = target.closest("td")?.dataset.col ?? "name";
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const cells = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-stop]")).filter(
        (c) => c.offsetWidth && !c.matches(":disabled"),
      );
      cells[cells.indexOf(target) + (e.key === "ArrowRight" ? 1 : -1)]?.focus();
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown")
      p.move(row.id, e.key === "ArrowDown" ? 1 : -1, col);
    else if (e.key === "F2") col === "owner" || p.mobile ? p.more(row) : begin(row);
    else if (e.key === " " && col !== "actions") {
      if (!row.reason) p.select([row.id], !p.selected.has(row.id));
    } else if (e.key === "Enter" && !target.closest("button")) p.open(row.id, col);
    else return;
    e.preventDefault();
  }
  return (
    <Table
      aria-label="项目台账"
      className="ledger-grid"
      style={{ minWidth: p.mobile ? 0 : p.compact ? 876 : 1236 }}
    >
      <colgroup>
        <col style={{ width: 40 }} />
        {shown.map((f) => (
          <col key={f} style={{ width: f === "name" ? undefined : columns[f][1] }} />
        ))}
        <col style={{ width: 128 }} />
      </colgroup>
      <TableHeader>
        <TableRow>
          <TableHead>
            <Checkbox
              aria-label="选择本页未复核项目"
              disabled={!pending.length}
              checked={checked === 0 ? false : checked === pending.length ? true : "indeterminate"}
              onCheckedChange={(on) => p.select(pending, !!on)}
            />
          </TableHead>
          {shown.map((f) => {
            const dir = p.query.sort === f ? p.query.direction : 0;
            return (
              <TableHead
                key={f}
                data-col={f}
                aria-sort={dir > 0 ? "ascending" : dir < 0 ? "descending" : "none"}
              >
                <button onClick={() => p.sort(f)}>
                  {columns[f][0]}
                  {dir > 0 ? <ArrowUp size={14} /> : dir < 0 ? <ArrowDown size={14} /> : null}
                </button>
              </TableHead>
            );
          })}
          <TableHead>操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {p.rows.map((row) => (
          <TableRow
            key={row.id}
            data-id={row.id}
            data-current={p.current === row.id}
            data-checked={p.selected.has(row.id)}
            onKeyDown={(e) => key(e, row)}
            onClick={(e) => {
              if (!(e.target as HTMLElement).closest("button,input,label")) p.open(row.id);
            }}
          >
            <TableCell data-col="check" onClick={(e) => e.stopPropagation()}>
              <Checkbox
                data-stop=""
                tabIndex={-1}
                aria-label={"选择 " + row.id}
                checked={p.selected.has(row.id)}
                disabled={!!row.reason}
                onCheckedChange={(on) => p.select([row.id], !!on)}
              />
            </TableCell>
            {shown.map((f) =>
              f === "name" ? (
                <TableCell key={f} data-col="name">
                  {p.editing === row.id ? (
                    <Input
                      autoFocus
                      aria-label="项目名称"
                      value={draft}
                      aria-invalid={invalid}
                      onChange={(e) => {
                        setDraft(e.target.value);
                        setInvalid(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.nativeEvent.isComposing) return;
                        if (e.key === "Escape") {
                          e.stopPropagation();
                          p.edit("");
                        }
                        if (e.key === "Enter") {
                          if (!draft.trim()) {
                            setInvalid(true);
                            e.currentTarget.setCustomValidity("名称不能为空");
                            e.currentTarget.reportValidity();
                          } else p.rename(row, draft.trim());
                        }
                      }}
                      onInput={(e) => e.currentTarget.setCustomValidity("")}
                      onBlur={() => p.edit("")}
                    />
                  ) : (
                    <button
                      data-stop=""
                      className="project"
                      title={row.name}
                      tabIndex={p.cursor === row.id ? 0 : -1}
                      onClick={() => p.open(row.id)}
                    >
                      {row.name}
                    </button>
                  )}
                </TableCell>
              ) : (
                <TableCell
                  key={f}
                  data-col={f}
                  data-stop=""
                  tabIndex={-1}
                  {...(f === "owner" && {
                    title: "双击编辑负责人",
                    onClick: (event) => {
                      event.stopPropagation();
                      event.currentTarget.focus();
                    },
                    onDoubleClick: () => p.more(row),
                  })}
                >
                  {value(row, f)}
                </TableCell>
              ),
            )}
            <TableCell data-col="actions" onClick={(e) => e.stopPropagation()}>
              <button
                className="crease-control crease-action"
                data-stop=""
                tabIndex={-1}
                disabled={!!row.reason || row.owner === "我"}
                onClick={() => p.claim(row)}
              >
                {row.reason ? "已复核" : row.owner === "我" ? "已认领" : "认领"}
              </button>
              <button
                className="crease-icon crease-action"
                data-stop=""
                tabIndex={-1}
                aria-label={row.id + " 更多操作"}
                onClick={() => p.more(row)}
              >
                <Ellipsis size={16} />
              </button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
