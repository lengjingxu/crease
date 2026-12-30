import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { undoDuration } from "./timing";
type Notice = { text: string; undo?: () => void };
export function useNotice() {
  return useState<Notice>();
}
export function Feedback({
  notice,
  setNotice,
}: {
  notice?: Notice;
  setNotice: Dispatch<SetStateAction<Notice | undefined>>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const clock = useRef({ notice, left: undoDuration });
  useEffect(() => {
    if (!notice) return;
    const el = ref.current!;
    if (clock.current.notice !== notice) clock.current = { notice, left: undoDuration };
    let started = 0,
      timer: number | undefined;
    function pause() {
      if (timer === undefined) return;
      clearTimeout(timer);
      timer = undefined;
      clock.current.left -= performance.now() - started;
    }
    function sync() {
      if (
        document.hidden ||
        el.matches(":focus-within") ||
        (matchMedia("(hover:hover)").matches && el.matches(":hover"))
      )
        return pause();
      if (timer !== undefined) return;
      started = performance.now();
      timer = window.setTimeout(() => setNotice(undefined), clock.current.left);
    }
    const events = ["mouseenter", "mouseleave", "focusin", "focusout"];
    events.forEach((k) => el.addEventListener(k, sync));
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      pause();
      events.forEach((k) => el.removeEventListener(k, sync));
      document.removeEventListener("visibilitychange", sync);
    };
  }, [notice, setNotice]);
  return (
    <div ref={ref} className="feedback" data-visible={!!notice}>
      <span role="status" aria-atomic="true">
        {notice?.text}
      </span>
      {notice?.undo && (
        <button className="crease-control crease-action" data-write="" onClick={notice.undo}>
          撤销
        </button>
      )}
    </div>
  );
}
export function useBreakpoint(query: string) {
  const [matches, set] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query);
    const update = () => set(m.matches);
    update();
    m.addEventListener("change", update);
    return () => m.removeEventListener("change", update);
  }, [query]);
  return matches;
}
