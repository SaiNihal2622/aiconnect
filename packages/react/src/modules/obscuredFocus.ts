// Checks whether an element's bounding box is completely covered by an open overlay layer
// (e.g., a docked side panel on desktop) so keyboard focus never lands on an invisible control
// behind the panel (WCAG 2.2 SC 2.4.11 Focus Not Obscured).

export interface BoxRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export function isObscuredByLayer(target: BoxRect, layer: BoxRect): boolean {
  if (layer.width <= 0 || layer.height <= 0) {
    return false;
  }
  if (target.width <= 0 && target.height <= 0) {
    return false;
  }
  return (
    target.left >= layer.left &&
    target.right <= layer.right &&
    target.top >= layer.top &&
    target.bottom <= layer.bottom
  );
}

// Returns true when `target` is actually hidden behind `layerEl` (not inside an open popover or
// top-layer dialog sitting above the panel).
export function isElementObscuredByLayer(target: HTMLElement, layerEl: HTMLElement): boolean {
  if (target.closest('[popover]:popover-open, dialog[open], .offcanvas.show, [aria-modal="true"], [role="dialog"]')) {
    return false;
  }
  const tRect = target.getBoundingClientRect();
  const lRect = layerEl.getBoundingClientRect();
  if (!isObscuredByLayer(tRect, lRect)) {
    return false;
  }
  if (typeof document.elementFromPoint === 'function') {
    const cx = tRect.left + tRect.width / 2;
    const cy = tRect.top + tRect.height / 2;
    const topEl = document.elementFromPoint(cx, cy);
    if (topEl && (target === topEl || target.contains(topEl) || topEl.contains(target))) {
      return false;
    }
  }
  return true;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  'iframe',
  'video[controls]',
  'audio[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

// Finds the next (or previous) focusable element in DOM order that is not obscured by `layerEl`.
// Uses compareDocumentPosition so controls not in FOCUSABLE_SELECTOR (e.g. <summary>) still work.
export function findNextVisibleFocusable(
  current: HTMLElement,
  layerEl: HTMLElement,
  backwards: boolean,
): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  const candidates = backwards ? all.slice().reverse() : all;
  const flag = backwards ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
  for (const candidate of candidates) {
    if (candidate === current || layerEl.contains(candidate)) {
      continue;
    }
    if ((current.compareDocumentPosition(candidate) & flag) === 0) {
      continue;
    }
    const rect = candidate.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      continue;
    }
    if (!isElementObscuredByLayer(candidate, layerEl)) {
      return candidate;
    }
  }
  return null;
}
