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
    const style = getComputedStyle(el);
    const radius = style.borderRadius;
    const name = el.ariaLabel || el.placeholder || el.textContent.trim() || el.id;
    if (
      height !== (tag ? (touch ? 24 : 22) : size) ||
      radius !== (tag ? "4px" : "8px") ||
      (icon && width !== size) ||
      (!tag && touch && width < size)
    ) {
      throw new Error(`${innerWidth} ${name} ${width}×${height} radius ${radius}`);
    }
    // Inspect resting actions only. Focus, hover and persistent selection have their own cues.
    if (
      el.matches('.crease-action, [data-slot="button"]:is([data-variant="secondary"], [data-variant="outline"], [data-variant="ghost"])') &&
      !el.matches(':hover, :active, :focus-visible, [aria-pressed="true"], [aria-current]') &&
      (style.backgroundColor !== "rgba(0, 0, 0, 0)" ||
        style.backgroundImage !== "none" ||
        style.borderWidth !== "0px" ||
        style.outlineStyle !== "none" ||
        style.boxShadow !== "none")
    ) {
      throw new Error(`${innerWidth} ${name} 次操作出现独立底色、描边或阴影`);
    }
    measured.push(name);
  }
  if (!measured.length) throw new Error("No rendered controls");
  return measured.length;
}
