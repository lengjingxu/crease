import { useLayoutEffect, useState, type ReactNode } from "react";

export function SummaryStrip({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="crease-summary crease-ink">
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ListDetail({ list, detail, open }: { list: ReactNode; detail: ReactNode; open: boolean }) {
  return (
    <div className="crease-split crease-glass" data-open={open}>
      <section aria-label="列表" className="min-w-0">
        {list}
      </section>
      {detail && (
        <aside aria-label="详情" className="min-w-0">
          {detail}
        </aside>
      )}
    </div>
  );
}

type Position = { focus: string; top: number; scroll: number };
const latest = new Map<string, { href: string; key: string }>();
const positions = new Map<string, Position>();

// One snapshot per history entry. Only public query values go into the fragment.
export function useListHistory(route: string) {
  const prefix = "#" + route;
  const read = () => {
    const fields = location.hash
      .slice(1)
      .split("&")
      .filter((part) => !part.startsWith("rrpass="));
    return new URLSearchParams(fields.slice(1).join("&"));
  };
  const [params, setParams] = useState(read);
  const [visit, setVisit] = useState(0);
  const href = (next: URLSearchParams) => prefix + (next.size ? "&" + next : "");

  function update(changes: Record<string, string>, push = false) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (push) {
      const source = new URLSearchParams(next);
      source.delete("detail");
      history.replaceState(history.state, "", href(source));
      latest.set(route, { href: href(source), key: history.state.listKey });
      history.pushState({ listKey: crypto.randomUUID(), fromList: true }, "", href(next));
      setVisit((v) => v + 1);
    } else {
      history.replaceState(history.state, "", href(next));
    }
    setParams(next);
  }

  useLayoutEffect(() => {
    function enter() {
      if (
        location.hash
          .slice(1)
          .split("&")
          .find((part) => !part.startsWith("rrpass=")) !== route
      )
        return;
      if (!history.state?.listKey) {
        const key = crypto.randomUUID();
        const last = latest.get(route);
        const resume = location.hash === prefix ? last : undefined;
        const pos = resume && positions.get(resume.key);
        if (pos) positions.set(key, pos);
        history.replaceState({ ...history.state, listKey: key }, "", resume?.href ?? location.hash);
      }
      setParams(read());
      setVisit((v) => v + 1);
    }
    enter();
    window.addEventListener("popstate", enter);
    return () => window.removeEventListener("popstate", enter);
  }, [route]);

  useLayoutEffect(() => {
    if (visit && !params.has("detail")) latest.set(route, { href: href(params), key: history.state.listKey });
  }, [route, params, visit]);

  useLayoutEffect(() => {
    if (!visit) return;
    const key = history.state.listKey;
    const list = !params.has("detail");
    const saved = positions.get(key);
    const target = saved && document.getElementById(saved.focus);
    if (saved && target?.getClientRects().length) {
      window.scrollBy(0, target.getBoundingClientRect().top - saved.top);
      target.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, saved?.scroll ?? 0);
      document.querySelector<HTMLElement>(list ? "main h1" : "[data-detail-title]")?.focus({ preventScroll: true });
    }
    function remember(event: Event) {
      if (history.state?.listKey !== key) return;
      const active = document.activeElement;
      const id = active?.closest("main") && active.id;
      if (!id && event.type === "focusin") return;
      const focus = id || positions.get(key)?.focus || "";
      const top = document.getElementById(focus)?.getBoundingClientRect().top ?? 0;
      const pos = { focus, top, scroll: scrollY };
      positions.set(key, pos);
    }
    window.addEventListener("focusin", remember);
    window.addEventListener("scroll", remember);
    return () => {
      window.removeEventListener("focusin", remember);
      window.removeEventListener("scroll", remember);
    };
  }, [visit]);

  return { params, update };
}
