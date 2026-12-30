import type { ReactNode } from "react";
export function Title({
  title,
  badge,
  announce,
  children,
}: {
  title: string;
  badge: string;
  announce?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="headline">
      <h1 tabIndex={-1} className="crease-engraved">
        {title}
      </h1>
      <span className="crease-ink tally crease-tag" tabIndex={-1} role={announce ? "status" : undefined}>
        {badge}
      </span>
      {children}
    </div>
  );
}
