"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { applyTheme, type ThemeChoice } from "@/lib/theme";

const choices: { id: ThemeChoice; label: string; Icon: typeof Sun }[] = [
  { id: "light", label: "Terang", Icon: Sun },
  { id: "dark", label: "Gelap", Icon: Moon },
  { id: "system", label: "Sistem", Icon: Monitor },
];

function subscribe(onStoreChange: () => void) {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme-choice"],
  });
  return () => observer.disconnect();
}

function currentChoice(): ThemeChoice {
  const choice = document.documentElement.dataset.themeChoice;
  if (choice === "light" || choice === "dark" || choice === "system") return choice;
  return "system";
}

export function ThemeSwitcher({ className = "" }: { className?: string }) {
  const choice = useSyncExternalStore(subscribe, currentChoice, () => "system" as const);

  return (
    <div
      role="radiogroup"
      aria-label="Tema"
      className={`theme-switch grid grid-cols-3 gap-1 rounded-md border border-outline-variant bg-surface-container-low p-1 ${className}`}
    >
      {choices.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          role="radio"
          data-choice={id}
          aria-checked={choice === id}
          suppressHydrationWarning
          onClick={() => applyTheme(id)}
          className="theme-option inline-flex min-h-9 items-center justify-center gap-1.5 rounded-sm px-2 text-xs font-medium text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus-visible:outline-2 focus-visible:outline-primary"
        >
          <Icon aria-hidden="true" size={15} strokeWidth={1.8} className="theme-icon" />
          <span className="theme-label">{label}</span>
        </button>
      ))}
    </div>
  );
}
