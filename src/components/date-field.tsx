"use client";

import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState, type KeyboardEvent } from "react";

const monthNames = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const monthShortNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const weekdayNames = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const triggerClass =
  "inline-flex min-h-10 w-full items-center justify-between gap-2 rounded-md border border-outline-variant bg-surface-container-lowest px-3 text-left text-sm text-on-surface outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50 data-[placeholder]:text-on-surface-variant/70";

const panelClass =
  "select-panel z-[100] rounded-md border border-outline-variant bg-surface-container-lowest p-3 text-on-surface shadow-lg";

const navButtonClass =
  "grid size-8 place-items-center rounded-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus-visible:outline-2 focus-visible:outline-primary";

type IsoDate = { year: number; month: number; day: number };

function parseIsoDate(value: string): IsoDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function toIsoDate({ year, month, day }: IsoDate) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatDate(value: string) {
  const parsed = parseIsoDate(value);
  if (!parsed) return "";
  return `${String(parsed.day).padStart(2, "0")} ${monthShortNames[parsed.month - 1]} ${parsed.year}`;
}

function formatMonth(value: string) {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return "";
  const month = Number(match[2]);
  if (month < 1 || month > 12) return "";
  return `${monthNames[month - 1]} ${match[1]}`;
}

function todayIsoDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function currentJakartaMonth() {
  return todayIsoDate().slice(0, 7);
}

function inRange(iso: string, min?: string, max?: string) {
  if (min && iso < min) return false;
  if (max && iso > max) return false;
  return true;
}

type CalendarDay = {
  iso: string | null;
  day: number | null;
};

function buildMonthGrid(year: number, month: number): CalendarDay[] {
  const firstWeekday = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: CalendarDay[] = Array.from({ length: firstWeekday }, () => ({
    iso: null,
    day: null,
  }));
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({ iso: toIsoDate({ year, month, day }), day });
  }
  return cells;
}

function moveDayFocus(event: KeyboardEvent<HTMLDivElement>) {
  const key = event.key;
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(key)) return;
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;
  const buttons = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-iso]"),
  );
  const index = buttons.indexOf(target);
  if (index === -1) return;
  const offset =
    key === "ArrowLeft"
      ? -1
      : key === "ArrowRight"
        ? 1
        : key === "ArrowUp"
          ? -7
          : 7;
  const next = buttons[index + offset];
  if (!next) return;
  event.preventDefault();
  next.focus();
}

function CalendarGrid({
  year,
  month,
  value,
  min,
  max,
  onPick,
}: {
  year: number;
  month: number;
  value: string;
  min?: string;
  max?: string;
  onPick: (iso: string) => void;
}) {
  const cells = useMemo(() => buildMonthGrid(year, month), [year, month]);
  const today = todayIsoDate();

  return (
    <div
      role="grid"
      aria-label={`${monthNames[month - 1]} ${year}`}
      onKeyDown={moveDayFocus}
      className="grid grid-cols-7 gap-0.5"
    >
      {weekdayNames.map((name) => (
        <span
          key={name}
          aria-hidden="true"
          className="grid h-7 place-items-center font-mono text-[10px] uppercase text-on-surface-variant"
        >
          {name}
        </span>
      ))}
      {cells.map((cell, index) => {
        if (cell.iso === null || cell.day === null) {
          return <span key={`blank-${index}`} aria-hidden="true" />;
        }
        const iso = cell.iso;
        return (
          <button
            key={iso}
            type="button"
            data-iso={iso}
            disabled={!inRange(iso, min, max)}
            aria-pressed={value === iso}
            aria-label={formatDate(iso)}
            onClick={() => onPick(iso)}
            className={`grid h-8 place-items-center rounded-sm text-xs tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/30 disabled:opacity-30 ${
              value === iso
                ? "bg-primary font-medium text-on-primary"
                : iso === today
                  ? "bg-secondary-container font-medium text-on-secondary-container hover:bg-secondary-container/70"
                  : "text-on-surface hover:bg-surface-container"
            }`}
          >
            {cell.day}
          </button>
        );
      })}
    </div>
  );
}

type DateFieldProps = {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  min?: string;
  max?: string;
  ariaLabel?: string;
  className?: string;
};

export function DateField({
  value,
  onValueChange,
  placeholder = "Pilih tanggal",
  required = false,
  disabled = false,
  min,
  max,
  ariaLabel,
  className = "",
}: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const selected = parseIsoDate(value);
  const [view, setView] = useState(() => ({
    year: selected?.year ?? Number(todayIsoDate().slice(0, 4)),
    month: selected?.month ?? Number(todayIsoDate().slice(5, 7)),
  }));

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) return;
    const base = selected ?? parseIsoDate(todayIsoDate());
    if (base) setView({ year: base.year, month: base.month });
  }

  function shiftMonth(delta: number) {
    setView((current) => {
      const next = new Date(Date.UTC(current.year, current.month - 1 + delta, 1));
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1 };
    });
  }

  function pick(iso: string) {
    onValueChange(iso);
    setOpen(false);
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          data-placeholder={value ? undefined : ""}
          className={`${triggerClass} ${className}`}
        >
          <span className="truncate">
            {value ? formatDate(value) : placeholder}
          </span>
          <CalendarDays
            aria-hidden="true"
            size={16}
            className="shrink-0 text-on-surface-variant"
          />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          side="bottom"
          sideOffset={4}
          collisionPadding={8}
          onOpenAutoFocus={(event) => event.preventDefault()}
          className={`${panelClass} w-64`}
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="Bulan sebelumnya"
              onClick={() => shiftMonth(-1)}
              className={navButtonClass}
            >
              <ChevronLeft aria-hidden="true" size={16} />
            </button>
            <p className="text-sm font-medium">
              {monthNames[view.month - 1]} {view.year}
            </p>
            <button
              type="button"
              aria-label="Bulan berikutnya"
              onClick={() => shiftMonth(1)}
              className={navButtonClass}
            >
              <ChevronRight aria-hidden="true" size={16} />
            </button>
          </div>
          <CalendarGrid
            year={view.year}
            month={view.month}
            value={value}
            min={min}
            max={max}
            onPick={pick}
          />
          <div className="mt-2 flex items-center justify-between border-t border-outline-variant pt-2">
            <button
              type="button"
              disabled={!inRange(todayIsoDate(), min, max)}
              onClick={() => pick(todayIsoDate())}
              className="rounded-sm px-2 py-1 text-xs font-medium text-primary hover:bg-secondary-container focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
            >
              Hari ini
            </button>
            {value && !required && (
              <button
                type="button"
                onClick={() => {
                  onValueChange("");
                  setOpen(false);
                }}
                className="rounded-sm px-2 py-1 text-xs text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus-visible:outline-2 focus-visible:outline-primary"
              >
                Hapus
              </button>
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

type MonthFieldProps = {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
};

export function MonthField({
  value,
  onValueChange,
  placeholder = "Pilih bulan",
  disabled = false,
  ariaLabel,
  className = "",
}: MonthFieldProps) {
  const [open, setOpen] = useState(false);
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  const selectedYear = match ? Number(match[1]) : null;
  const [viewYear, setViewYear] = useState(
    () => selectedYear ?? Number(currentJakartaMonth().slice(0, 4)),
  );

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setViewYear(selectedYear ?? Number(currentJakartaMonth().slice(0, 4)));
    }
  }

  function pick(year: number, month: number) {
    onValueChange(`${year}-${String(month).padStart(2, "0")}`);
    setOpen(false);
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          data-placeholder={value ? undefined : ""}
          className={`${triggerClass} ${className}`}
        >
          <span className="truncate">
            {value ? formatMonth(value) : placeholder}
          </span>
          <CalendarDays
            aria-hidden="true"
            size={16}
            className="shrink-0 text-on-surface-variant"
          />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          side="bottom"
          sideOffset={4}
          collisionPadding={8}
          onOpenAutoFocus={(event) => event.preventDefault()}
          className={`${panelClass} w-60`}
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="Tahun sebelumnya"
              onClick={() => setViewYear((year) => year - 1)}
              className={navButtonClass}
            >
              <ChevronLeft aria-hidden="true" size={16} />
            </button>
            <p className="text-sm font-medium">{viewYear}</p>
            <button
              type="button"
              aria-label="Tahun berikutnya"
              onClick={() => setViewYear((year) => year + 1)}
              className={navButtonClass}
            >
              <ChevronRight aria-hidden="true" size={16} />
            </button>
          </div>
          <div role="grid" aria-label={`Pilih bulan ${viewYear}`} className="grid grid-cols-3 gap-1">
            {monthNames.map((name, index) => {
              const month = index + 1;
              const iso = `${viewYear}-${String(month).padStart(2, "0")}`;
              const selected = value === iso;
              return (
                <button
                  key={name}
                  type="button"
                  data-iso={iso}
                  aria-pressed={selected}
                  onClick={() => pick(viewYear, month)}
                  className={`min-h-9 rounded-sm px-2 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/30 ${
                    selected
                      ? "bg-primary font-medium text-on-primary"
                      : "text-on-surface hover:bg-surface-container"
                  }`}
                >
                  {monthShortNames[index]}
                </button>
              );
            })}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
