import type { ReactNode } from "react";
export function Title({ title, badge, children }: { title: string; badge: string; children?: ReactNode }) {
  return (
    <div className="headline">
      <h1 tabIndex={-1} className="crease-engraved">
        {title}
      </h1>
      <span className="crease-ink tally" role="status">
        {badge}
      </span>
      {children}
    </div>
  );
}
