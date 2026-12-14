"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Warns before an edited form is left unsaved: the browser's own prompt on reload or closing the
 * tab, and a confirm on in-app links. Put `changed` on the form's `onChange` and call `saved` once
 * the changes are stored.
 *
 * Edits made with buttons fire no change event, so editors also call `changed` from their update
 * callbacks.
 *
 * shortcut: the browser's Back button is not caught (Next's client router cannot be held); upgrade
 * if people report lost work.
 */
export function useUnsavedChanges(message: string) {
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = ""; // browsers before preventDefault() support (Chrome < 119)
    };
    // Capture on the document runs before next/link's handler; stopping it there keeps the page.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!(a instanceof HTMLAnchorElement) || a.target === "_blank" || a.hasAttribute("download")) return;
      const to = new URL(a.href, location.href);
      if (to.protocol !== "http:" && to.protocol !== "https:") return; // mailto:, tel: do not leave the page
      if (to.origin === location.origin && to.pathname === location.pathname && to.search === location.search) return; // an anchor on this page
      if (window.confirm(message)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, message]);

  return { changed: useCallback(() => setDirty(true), []), saved: useCallback(() => setDirty(false), []) };
}
