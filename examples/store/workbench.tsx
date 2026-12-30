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

export function Workbench({ library = false, initialDark = false }: { library?: boolean; initialDark?: boolean }) {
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
    const title = Array.from(document.querySelectorAll<HTMLElement>(".ledger h1")).find((el) => el.offsetWidth);
    const saved = lastFocus.current.get(scene.id);
    if (saved?.offsetWidth && !saved.matches(":disabled")) saved.focus({ preventScroll: true });
    else if (!document.querySelector(".review h2")?.clientWidth) title?.focus({ preventScroll: true });
    function remember(e: FocusEvent) {
      if (e.target instanceof HTMLElement && e.target.closest("main, aside.review"))
        lastFocus.current.set(scene.id, e.target);
    }
    document.addEventListener("focusin", remember);
    return () => document.removeEventListener("focusin", remember);
  }, [scene]);
  const nav = (
    <>
      {library && (
        <a href="#components" title="返回组件库" aria-label="返回组件库">
          <Library />
        </a>
      )}
      {scenes.map(({ id, title, icon: Icon }) => (
        <a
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
      className="scene-picker"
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
          <button aria-label="切换明暗" onClick={() => setDark(!dark)}>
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
