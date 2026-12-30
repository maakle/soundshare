"use client";

import { useSyncExternalStore } from "react";
import { PanelLeft } from "lucide-react";

// The attribute on <html> is the state, so CSS can use it before hydration.
// The inline script in the root layout restores it from storage.
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

const isCollapsed = () =>
  document.documentElement.hasAttribute("data-sidebar-collapsed");

function toggle() {
  const collapsed = document.documentElement.toggleAttribute("data-sidebar-collapsed");
  try {
    localStorage.setItem("sidebar", collapsed ? "collapsed" : "open");
  } catch {
    // Storage can be blocked. It still works until the next full load.
  }
  listeners.forEach((listener) => listener());
}

export function SidebarToggle() {
  const collapsed = useSyncExternalStore(subscribe, isCollapsed, () => false);
  return (
    <button
      type="button"
      aria-label="Sidebar"
      aria-expanded={!collapsed}
      title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      onClick={toggle}
      className="grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
    >
      <PanelLeft className="size-4.5" />
    </button>
  );
}
