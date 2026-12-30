// Run with page.evaluate(verifyControls) on an open workbench or library example.
export function verifyControls() {
  const touch = matchMedia("(max-width: 987px), (any-pointer: coarse)").matches;
  const size = touch ? 44 : 32;
  const controls = document.querySelectorAll(
    '[data-slot="button"], [data-slot="input"], [data-slot="select-trigger"], [data-slot="dialog-close"], ' +
      '.ledger select, .ledger-dialog select, .ledger nav a, .ledger button, [data-slot="badge"], ' +
      ".record-status, .tally, .counts, .flag, .legend span",
  );
  const measured = [];
  for (const el of controls) {
    if (
      !el.offsetWidth ||
      el.matches(
        "input[type=checkbox], input[type=radio], [role=checkbox], .line button, .project, .ledger-grid th button",
      )
    )
      continue;
    const tag = el.matches(
      '[data-slot="badge"]:not(a,button), .record-status, .tally, .counts, .flag, .legend span',
    );
    const icon = el.matches('[data-size^=icon], .crease-icon, [data-slot="dialog-close"]');
    const { offsetHeight: height, offsetWidth: width } = el;
    const radius = getComputedStyle(el).borderRadius;
    const name = el.ariaLabel || el.placeholder || el.textContent.trim() || el.id;
    if (
      height !== (tag ? (touch ? 24 : 22) : size) ||
      radius !== (tag ? "4px" : "8px") ||
      (icon && width !== size) ||
      (!tag && touch && width < size)
    ) {
      throw new Error(`${innerWidth} ${name} ${width}×${height} radius ${radius}`);
    }
    measured.push(name);
  }
  if (!measured.length) throw new Error("No rendered controls");
  return measured.length;
}
