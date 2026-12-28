/**
 * One tooltip for every element with a `data-tooltip` attribute (ADR-0185). It shows the text
 * after a short hover, or at once when the element takes keyboard focus. Escape, a press, a scroll,
 * or leaving the element hides it. The tooltip repeats the accessible name, so screen readers skip it.
 * The listeners live on the document, so a button adds no React state and no handler of its own.
 * A `data-tooltip-side="right"` element gets a wider tooltip to its right, which keeps line breaks.
 * The tool rail uses it for its kind guides, and gives the same text as the button's description (ADR-0188).
 */

/** The hover delay, so a pointer that passes over a row of buttons shows no flicker. */
export const TOOLTIP_DELAY_MS = 400;

/** The gap between the element and the tooltip, and the least margin to the window edge. */
const GAP = 6;
const MARGIN = 8;

let installedOn: Document | null = null;
let tip: HTMLDivElement | null = null;
let current: HTMLElement | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function owner(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  return target.closest<HTMLElement>("[data-tooltip]");
}

function keyboardFocus(element: HTMLElement): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

function tipFor(doc: Document): HTMLDivElement {
  if (!tip) {
    tip = doc.createElement("div");
    tip.className = "es-tooltip";
    tip.setAttribute("aria-hidden", "true");
    tip.dataset.testid = "tooltip";
  }
  if (!tip.isConnected) doc.body.append(tip);
  return tip;
}

function clearTimer(): void {
  if (timer !== undefined) clearTimeout(timer);
  timer = undefined;
}

/** Hides the tooltip. */
export function hideTooltip(): void {
  clearTimer();
  current = null;
  if (tip) tip.hidden = true;
}

function show(element: HTMLElement): void {
  clearTimer();
  const text = element.dataset.tooltip;
  if (!element.isConnected || !text) return;
  const doc = element.ownerDocument;
  const view = doc.defaultView;
  const box = tipFor(doc);
  current = element;
  const right = element.dataset.tooltipSide === "right";
  box.textContent = text;
  box.classList.toggle("es-tooltip-wide", right);
  box.hidden = false;
  const anchor = element.getBoundingClientRect();
  const width = box.offsetWidth;
  const height = box.offsetHeight;
  const viewWidth = view?.innerWidth ?? 0;
  const viewHeight = view?.innerHeight ?? 0;
  if (right && anchor.right + GAP + width <= viewWidth - MARGIN) {
    // Beside the element, centred on it, so it covers none of its neighbours in a column.
    // A narrow window, where the rail runs along the bottom, falls back to above or below.
    const middle = anchor.top + anchor.height / 2 - height / 2;
    const besideTop = Math.max(MARGIN, Math.min(middle, viewHeight - height - MARGIN));
    box.style.top = `${Math.round(besideTop)}px`;
    box.style.left = `${Math.round(anchor.right + GAP)}px`;
    return;
  }
  // Below the element, or above it when the window ends first, and never past a side edge.
  let top = anchor.bottom + GAP;
  if (top + height > viewHeight - MARGIN) top = Math.max(MARGIN, anchor.top - GAP - height);
  const centred = anchor.left + anchor.width / 2 - width / 2;
  const left = Math.max(MARGIN, Math.min(centred, viewWidth - width - MARGIN));
  box.style.top = `${Math.round(top)}px`;
  box.style.left = `${Math.round(left)}px`;
}

function onPointerOver(event: PointerEvent): void {
  if (event.pointerType === "touch") return;
  const element = owner(event.target);
  if (!element || element === current) return;
  hideTooltip();
  current = element;
  timer = setTimeout(() => show(element), TOOLTIP_DELAY_MS);
}

function onPointerOut(event: PointerEvent): void {
  if (!current) return;
  const next = event.relatedTarget;
  if (next instanceof Node && current.contains(next)) return;
  // Focus keeps a keyboard tooltip up while the pointer moves away.
  if (current === current.ownerDocument.activeElement && keyboardFocus(current)) return;
  hideTooltip();
}

function onFocusIn(event: FocusEvent): void {
  const element = owner(event.target);
  if (!element) return;
  if (keyboardFocus(element)) show(element);
}

function onFocusOut(event: FocusEvent): void {
  if (current && owner(event.target) === current) hideTooltip();
}

function onKeyDown(event: KeyboardEvent): void {
  // Escape only hides the tooltip. The panel or dialog under it still sees the key.
  if (event.key === "Escape" && current) hideTooltip();
}

/** Adds the document listeners once. Each IconButton calls it, so pages need no set-up. */
export function installTooltips(doc: Document = document): void {
  if (installedOn === doc) return;
  installedOn = doc;
  doc.addEventListener("pointerover", onPointerOver, true);
  doc.addEventListener("pointerout", onPointerOut, true);
  doc.addEventListener("focusin", onFocusIn, true);
  doc.addEventListener("focusout", onFocusOut, true);
  doc.addEventListener("keydown", onKeyDown, true);
  doc.addEventListener("pointerdown", hideTooltip, true);
  doc.addEventListener("scroll", hideTooltip, true);
}
