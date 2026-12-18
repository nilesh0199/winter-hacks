"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";

export interface OriginMenuAction {
  label: string;
  description?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

/**
 * Grows into a menu / Origin-aware menu (Nav PDF #3 & Motion PDF #7):
 * Expands smoothly out of the trigger button's bottom-right corner in 150ms.
 */
export function OriginMenu({
  actions,
  label = "Quick actions",
}: {
  actions: OriginMenuAction[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={label}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 text-xs font-medium text-ink shadow-sm transition-colors hover:bg-surface-subtle"
      >
        <Plus
          className={`h-3.5 w-3.5 transition-transform duration-200 ${
            open ? "rotate-45 text-accent" : "rotate-0"
          }`}
        />
        <span>Actions</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="origin-menu-popover"
            role="menu"
            initial={{ opacity: 0, scale: 0.94, y: -4, filter: "blur(4px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.94, y: -4, filter: "blur(4px)" }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-11 z-40 w-60 origin-top-right rounded-2xl border border-black/10 bg-white p-1.5 shadow-pill"
          >
            {actions.map((action, idx) => (
              <button
                key={idx}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  action.onSelect();
                }}
                className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left transition-colors hover:bg-surface-subtle"
              >
                <span className="mt-0.5 text-accent">{action.icon}</span>
                <div>
                  <p className="text-xs font-medium text-ink">{action.label}</p>
                  {action.description && (
                    <p className="text-[11px] text-ink-muted">
                      {action.description}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
