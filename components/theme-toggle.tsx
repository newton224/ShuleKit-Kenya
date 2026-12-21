"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

const order = ["light", "dark", "system"] as const;
const labels = { light: "Light", dark: "Dark", system: "System" } as const;

function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

/** Single button that cycles light → dark → system. */
export function ThemeToggle() {
  const { theme = "system", setTheme } = useTheme();
  const mounted = useMounted();
  const current = (mounted && order.includes(theme as (typeof order)[number]) ? theme : "system") as (typeof order)[number];
  const next = order[(order.indexOf(current) + 1) % order.length];
  const Icon = current === "light" ? Sun : current === "dark" ? Moon : Monitor;

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      className="inline-flex size-11 items-center justify-center rounded-xl text-foreground transition hover:bg-soft"
      aria-label={`Theme: ${labels[current]}. Switch to ${labels[next]}`}
      title={`Theme: ${labels[current]}`}
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  );
}

/** Three-option selector used inside the mobile menu. */
export function ThemeSegmented() {
  const { theme = "system", setTheme } = useTheme();
  const mounted = useMounted();
  const options = [
    { value: "light", label: "Light", Icon: Sun },
    { value: "dark", label: "Dark", Icon: Moon },
    { value: "system", label: "System", Icon: Monitor },
  ] as const;

  return (
    <div role="radiogroup" aria-label="Colour theme" className="grid grid-cols-3 gap-1 rounded-xl bg-soft p-1">
      {options.map(({ value, label, Icon }) => {
        const active = mounted && theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(value)}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition ${
              active ? "bg-surface text-primary shadow-sm" : "text-muted hover:text-foreground"
            }`}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
