"use client";

// Adapted from https://magicui.design/docs/components/animated-theme-toggler,
// keeping only the circle animation.
import { useRef, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const DURATION = 400;

// The class on <html> is the source of truth. A script in the root layout sets
// it before the first paint.
const isDarkNow = () => document.documentElement.classList.contains("dark");

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observer.disconnect();
}

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {
    // Storage can be disabled. The choice then lasts until the page reloads.
  }
}

export function AnimatedThemeToggler({ className }: { className?: string }) {
  const isDark = useSyncExternalStore(subscribe, isDarkNow, () => false);
  const button = useRef<HTMLButtonElement>(null);

  function toggle() {
    const root = document.documentElement;
    if (!button.current || root.dataset.themeTransition) return;

    const dark = !isDarkNow();
    if (
      !document.startViewTransition ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      applyTheme(dark);
      return;
    }

    const { top, left, width, height } = button.current.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const { innerWidth: w, innerHeight: h } = window;
    const radius = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
    // Percentages, because Chrome misplaces px values on fractional display
    // scales. A circle's percentage radius resolves against hypot(w, h) / √2.
    const at = `at ${(x / w) * 100}% ${(y / h) * 100}%`;
    const end = (radius / (Math.hypot(w, h) / Math.SQRT2)) * 100;
    const clipPath = [`circle(0% ${at})`, `circle(${end}% ${at})`];

    root.dataset.themeTransition = "active";
    // Firefox paints one frame before the animation starts, so clip it in CSS.
    root.style.setProperty("--theme-clip-from", clipPath[0]);
    const transition = document.startViewTransition(() => applyTheme(dark));
    let animation: Animation | undefined;
    transition.ready
      .then(() => {
        animation = root.animate(
          { clipPath },
          {
            duration: DURATION,
            easing: "ease-in-out",
            fill: "forwards",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      // The browser may skip the animation. The theme still changes.
      .catch(() => {});
    transition.finished
      .catch(() => {})
      .finally(() => {
        // Left in place, it would show the next theme before the next animation.
        animation?.cancel();
        delete root.dataset.themeTransition;
        root.style.removeProperty("--theme-clip-from");
      });
  }

  return (
    <button
      ref={button}
      type="button"
      aria-label="Dark mode"
      aria-pressed={isDark}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggle}
      className={cn(
        buttonVariants({ variant: "ghost", size: "icon" }),
        "size-9 shrink-0",
        className,
      )}
    >
      {isDark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}
