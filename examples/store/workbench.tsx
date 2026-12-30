import { Activity, useEffect, useRef, useState, type ReactNode } from "react";
import { CalendarDays, TableProperties, Library, Moon, ReceiptText, ShoppingCart, Sun } from "lucide-react";
import { routeFromHash } from "@/lib/hash-route";
import { Ledger } from "../ledger/main";
import { Purchase } from "./purchase";
import { Bills } from "./bills";
import { Roster } from "./roster";
import "./store.css";

const scenes = [
  { id: "ledger", title: "项目台账", icon: TableProperties },
  { id: "purchase", title: "采购单录入", icon: ShoppingCart },
  { id: "bills", title: "费用对账", icon: ReceiptText },
  { id: "roster", title: "门店周排班", icon: CalendarDays },
];
export const inStore = (id: string) => scenes.some((s) => s.id === id) || /^P-\d+$/.test(id);
const current = () => routeFromHash(document.body.dataset.start ?? "ledger");
export type ShellProps = { nav: ReactNode; mobile: ReactNode; dark: boolean; setDark: (v: boolean) => void };

export function Workbench({
  library = false,
  initialDark = false,
}: {
  library?: boolean;
  initialDark?: boolean;
}) {
  const lastFocus = useRef(new Map<string, HTMLElement>());
  const [hash, setHash] = useState(current);
  const [dark, setDark] = useState(initialDark);
  const scene = scenes.find((s) => s.id === hash) ?? scenes[0];
  const ledger = scene.id === "ledger";
  useEffect(() => {
    function sync() {
      setHash(current());
    }
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    if (!ledger) document.title = scene.title + " · CREASE";
    const title = Array.from(document.querySelectorAll<HTMLElement>(".ledger h1")).find(
      (el) => el.offsetWidth,
    );
    const saved = lastFocus.current.get(scene.id);
    if (saved?.offsetWidth && !saved.matches(":disabled")) saved.focus({ preventScroll: true });
    else if (!document.querySelector(".review h2")?.clientWidth)
      (
        title ??
        Array.from(document.querySelectorAll<HTMLElement>(".scene-picker")).find((el) => el.offsetWidth)
      )?.focus({ preventScroll: true });
    function remember(e: FocusEvent) {
      if (e.target instanceof HTMLElement && e.target.closest("main, aside.review"))
        lastFocus.current.set(scene.id, e.target);
    }
    document.addEventListener("focusin", remember);
    return () => document.removeEventListener("focusin", remember);
  }, [scene]);
  useEffect(() => {
    const vv = window.visualViewport;
    function resize() {
      if (!vv) return;
      const el = document.activeElement;
      const editing =
        el instanceof HTMLElement &&
        el.matches(".ledger :is(input,textarea)") &&
        vv.height < innerHeight - 100 &&
        vv.scale === 1;
      document.documentElement.style.setProperty("--work-height", editing ? vv.height + "px" : "100dvh");
      if (editing) requestAnimationFrame(() => el.scrollIntoView({ block: "nearest" }));
    }
    // A second tap can land on the next action at the same coordinates.
    let last: MouseEvent | undefined;
    function clear() {
      last = undefined;
    }
    const repeated = (e: MouseEvent) =>
      last &&
      e.timeStamp - last.timeStamp < 400 &&
      Math.hypot(e.clientX - last.clientX, e.clientY - last.clientY) < 24;
    let pressed: Element | null = null;
    let cancelled = false;
    function down(e: PointerEvent) {
      pressed = e.target instanceof Element ? e.target.closest(".ledger button") : null;
      cancelled = false;
      // The replacement can also be a focusable panel around a disabled action.
      if (repeated(e) && e.target instanceof Element && e.target.closest(".ledger")) e.preventDefault();
    }
    function cancel() {
      cancelled = !!pressed;
      pressed = null;
    }
    function up(e: PointerEvent) {
      if (pressed && !pressed.contains(document.elementFromPoint(e.clientX, e.clientY))) cancelled = true;
      pressed = null;
    }
    function guard(e: MouseEvent) {
      if (
        e.detail &&
        e.target instanceof Element &&
        e.target.closest(".ledger") &&
        (cancelled || repeated(e))
      ) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (!(e.target instanceof Element) || !e.target.closest(".ledger [data-write]")) return clear();
      last = e;
    }
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointerup", up, true);
    document.addEventListener("pointercancel", cancel, true);
    document.addEventListener("input", clear, true);
    document.addEventListener("click", guard, true);
    vv?.addEventListener("resize", resize);
    document.addEventListener("focusin", resize);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", cancel, true);
      document.removeEventListener("input", clear, true);
      document.removeEventListener("click", guard, true);
      vv?.removeEventListener("resize", resize);
      document.removeEventListener("focusin", resize);
      document.documentElement.style.removeProperty("--work-height");
    };
  }, [scene]);
  const nav = (
    <>
      {library && (
        <a className="crease-icon" href="#components" title="返回组件库" aria-label="返回组件库">
          <Library />
        </a>
      )}
      {scenes.map(({ id, title, icon: Icon }) => (
        <a
          className="crease-icon"
          key={id}
          href={"#" + id}
          aria-label={title}
          title={title}
          aria-current={scene.id === id ? "page" : undefined}
          onClick={(e) => {
            if (scene.id === id) e.preventDefault();
          }}
        >
          <Icon />
        </a>
      ))}
    </>
  );
  const mobile = (
    <select
      className="scene-picker crease-control"
      aria-label="切换场景"
      value={scene.id}
      onChange={(e) => (location.hash = e.target.value)}
    >
      {scenes.map((s) => (
        <option key={s.id} value={s.id}>
          {s.title}
        </option>
      ))}
      {library && <option value="components">返回组件库</option>}
    </select>
  );
  return (
    <>
      <Activity mode={ledger ? "visible" : "hidden"}>
        <Ledger {...{ nav, mobile, dark, setDark }} />
      </Activity>
      <div className="ledger crease-workspace store" hidden={ledger}>
        <nav className="crease-rail" aria-label="工作场景">
          {nav}
        </nav>
        <header className="crease-toolbar">
          <strong>CREASE</strong>
          <b>门店运营</b>
          {mobile}
          <span className="grow" />
          <button className="crease-icon" aria-label="切换明暗" onClick={() => setDark(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
        </header>
        <Activity mode={scene.id === "purchase" ? "visible" : "hidden"}>
          <Purchase />
        </Activity>
        <Activity mode={scene.id === "bills" ? "visible" : "hidden"}>
          <Bills />
        </Activity>
        <Activity mode={scene.id === "roster" ? "visible" : "hidden"}>
          <Roster />
        </Activity>
      </div>
    </>
  );
}
