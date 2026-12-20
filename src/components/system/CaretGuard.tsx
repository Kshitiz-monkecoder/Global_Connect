"use client";

import { useEffect } from "react";

const EDITABLE_SELECTOR =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]';

function isEditableTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest(EDITABLE_SELECTOR));
}

function selectionTouchesEditable(selection: Selection): boolean {
  const node = selection.anchorNode;
  const element =
    node instanceof Element ? node : (node?.parentElement ?? null);
  return Boolean(element?.closest(EDITABLE_SELECTOR));
}

/**
 * Prevents the browser (especially caret-browsing mode) from leaving a
 * collapsed blinking caret on headings, paragraphs, cards, links or buttons.
 * Non-collapsed selections are left untouched so text selection and copying
 * keep working, and inputs/textareas/contenteditable keep their normal caret.
 */
export default function CaretGuard() {
  useEffect(() => {
    if (document.designMode === "on") {
      document.designMode = "off";
    }

    let downX = 0;
    let downY = 0;
    let pointerDown = false;

    const clearCollapsedCaret = (eventTarget?: EventTarget | null) => {
      if (eventTarget && isEditableTarget(eventTarget)) return;
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return;
      if (!selection.isCollapsed) return;
      if (selectionTouchesEditable(selection)) return;
      selection.removeAllRanges();
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      pointerDown = true;
      downX = event.clientX;
      downY = event.clientY;
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!pointerDown) return;
      pointerDown = false;
      if (event.button !== 0) return;
      if (isEditableTarget(event.target)) return;
      const moved = Math.hypot(event.clientX - downX, event.clientY - downY);
      if (moved > 4) return;

      // Let the browser apply its native click/selection behaviour first,
      // then remove only a collapsed caret on non-editable content.
      window.requestAnimationFrame(() => clearCollapsedCaret(event.target));
    };

    const handleSelectionChange = () => {
      if (isEditableTarget(document.activeElement)) return;
      clearCollapsedCaret();
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("pointerup", handlePointerUp, true);
    document.addEventListener("selectionchange", handleSelectionChange);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("pointerup", handlePointerUp, true);
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  }, []);

  return null;
}
