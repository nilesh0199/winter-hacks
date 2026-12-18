"use client";

import { useEffect } from "react";

let lockCount = 0;
let savedScrollX = 0;
let savedScrollY = 0;
let savedHtmlOverflow = "";
let savedBodyOverflow = "";
let savedBodyPaddingRight = "";
let savedBodyPosition = "";
let savedBodyTop = "";
let savedBodyLeft = "";
let savedBodyRight = "";
let savedHtmlOverscroll = "";
let savedBodyOverscroll = "";

function isInsideScrollableAllowArea(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const container = target.closest<HTMLElement>("[data-scroll-lock-allow]");
  if (!container) return false;
  return container.scrollHeight > container.clientHeight + 1;
}

function handleWheelOrTouch(e: Event) {
  if (!isInsideScrollableAllowArea(e.target)) {
    if (e.cancelable) e.preventDefault();
  }
}

function lockScroll() {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  if (lockCount === 0) {
    const html = document.documentElement;
    const body = document.body;

    savedScrollX = window.scrollX;
    savedScrollY = window.scrollY;
    savedHtmlOverflow = html.style.overflow;
    savedBodyOverflow = body.style.overflow;
    savedBodyPaddingRight = body.style.paddingRight;
    savedBodyPosition = body.style.position;
    savedBodyTop = body.style.top;
    savedBodyLeft = body.style.left;
    savedBodyRight = body.style.right;
    savedHtmlOverscroll = html.style.overscrollBehavior;
    savedBodyOverscroll = body.style.overscrollBehavior;

    const scrollbarWidth = window.innerWidth - html.clientWidth;
    if (scrollbarWidth > 0) {
      const computedPadding =
        parseFloat(window.getComputedStyle(body).paddingRight || "0") || 0;
      body.style.paddingRight = `${computedPadding + scrollbarWidth}px`;
    }

    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    body.style.position = "fixed";
    body.style.top = `-${savedScrollY}px`;
    body.style.left = "0";
    body.style.right = "0";

    window.addEventListener("wheel", handleWheelOrTouch, { passive: false });
    window.addEventListener("touchmove", handleWheelOrTouch, { passive: false });
  }
  lockCount += 1;
}

function unlockScroll() {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  if (lockCount === 0) return;
  lockCount -= 1;
  if (lockCount === 0) {
    const html = document.documentElement;
    const body = document.body;

    window.removeEventListener("wheel", handleWheelOrTouch);
    window.removeEventListener("touchmove", handleWheelOrTouch);

    html.style.overflow = savedHtmlOverflow;
    html.style.overscrollBehavior = savedHtmlOverscroll;
    body.style.overflow = savedBodyOverflow;
    body.style.paddingRight = savedBodyPaddingRight;
    body.style.position = savedBodyPosition;
    body.style.top = savedBodyTop;
    body.style.left = savedBodyLeft;
    body.style.right = savedBodyRight;
    body.style.overscrollBehavior = savedBodyOverscroll;

    // Restore exact scroll coordinate immediately without triggering smooth scroll animation
    const prevBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(savedScrollX, savedScrollY);
    html.style.scrollBehavior = prevBehavior;
  }
}

/**
 * Reference-counted body scroll lock for modals and floating popovers.
 * Prevents background wheel/touch scrolling while compensating scrollbar width
 * and restoring exact scroll position on close.
 */
export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    lockScroll();
    return () => {
      unlockScroll();
    };
  }, [locked]);
}
