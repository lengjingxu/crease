import { createContext, useContext, useState, type ReactNode } from "react";
import sample from "./sample.json";
import { Button } from "@/components/ui/button";
import { Feedback, useNotice } from "./feedback";
import { Title } from "./title";
import type { Sample } from "./operations";

export type EventRecord = { scene: string; action: string; key: string; value?: unknown };
export type StoreAdapter = { data: Sample; onAction?: (event: EventRecord) => void };
export const StoreContext = createContext<StoreAdapter>({ data: sample });
export function useScene(scene: string) {
  const { data, onAction } = useContext(StoreContext);
  const [notice, setNotice] = useNotice();
  const [error, fail] = useState("");
  function report(action: string, key: string, text: string, undo?: () => void, value?: unknown) {
    fail("");
    onAction?.({ scene, action, key, value });
    setNotice({
      text,
      undo: undo
        ? () => {
            undo();
            fail("");
            setNotice({ text: "已撤销 · " + text.split(" · ")[0] });
            onAction?.({ scene, action: "undo", key });
          }
        : undefined,
    });
  }
  return { data, report, fail, frame: { scene, error, notice, setNotice } };
}
export function Frame({
  frame,
  title,
  badge,
  tools,
  children,
  back,
}: {
  frame: ReturnType<typeof useScene>["frame"];
  title: string;
  badge: string;
  tools?: ReactNode;
  children: ReactNode;
  back?: () => void;
}) {
  return (
    <main
      className={"ops " + frame.scene}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.nativeEvent.isComposing && !e.defaultPrevented) back?.();
      }}
    >
      <Title title={title} badge={badge}>
        <div className="op-line end">{tools}</div>
      </Title>
      <div className="op-canvas">{children}</div>
      {frame.error && (
        <div className="op-error" role="alert">
          {frame.error}
        </div>
      )}
      <Feedback notice={frame.notice} setNotice={frame.setNotice} />
    </main>
  );
}
export function Action({ children, ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button type="button" size="sm" variant="secondary" {...props}>
      {children}
    </Button>
  );
}
export function focusRow(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}
