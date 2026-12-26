"use client";

import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp, Search } from "lucide-react";
import { useMemo, useState } from "react";

export type SelectOption = {
  value: string;
  label: string;
};

type SelectFieldProps = {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder: string;
  required?: boolean;
  disabled?: boolean;
  searchable?: boolean;
  ariaLabel?: string;
  className?: string;
};

export function SelectField({
  value,
  onValueChange,
  options,
  placeholder,
  required = false,
  disabled = false,
  searchable = false,
  ariaLabel,
  className = "",
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const visibleOptions = useMemo(() => {
    if (!searchable || !search.trim()) return options;
    const term = search.trim().toLocaleLowerCase("id");
    return options.filter((option) =>
      option.label.toLocaleLowerCase("id").includes(term),
    );
  }, [options, search, searchable]);

  return (
    <Select.Root
      value={value || undefined}
      onValueChange={onValueChange}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setSearch("");
      }}
      required={required}
      disabled={disabled}
    >
      <Select.Trigger
        aria-label={ariaLabel}
        aria-required={required}
        className={`inline-flex min-h-10 w-full items-center justify-between gap-2 rounded-md border border-outline-variant bg-surface-container-lowest px-3 text-left text-sm text-on-surface outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      >
        <Select.Value placeholder={placeholder} />
        <Select.Icon aria-hidden="true" className="shrink-0 text-on-surface-variant">
          <ChevronDown size={16} />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          position="popper"
          side="bottom"
          sideOffset={4}
          collisionPadding={8}
          onKeyDown={(event) => {
            if (event.key !== "Escape") event.stopPropagation();
          }}
          className="select-panel z-[100] max-h-[min(var(--radix-select-content-available-height),20rem)] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest text-on-surface shadow-lg"
        >
          {searchable && (
            <div className="sticky top-0 z-10 border-b border-outline-variant bg-surface-container-lowest p-2">
              <label className="relative block">
                <span className="sr-only">Cari pilihan</span>
                <Search
                  aria-hidden="true"
                  size={15}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
                />
                <input
                  autoFocus={open}
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Escape") event.stopPropagation();
                  }}
                  placeholder="Cari kode atau sub-proses..."
                  className="min-h-9 w-full rounded-sm border border-outline-variant bg-surface px-2 pl-8 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </label>
            </div>
          )}
          <Select.ScrollUpButton className="flex h-7 items-center justify-center bg-surface-container-low text-on-surface-variant">
            <ChevronUp aria-hidden="true" size={16} />
          </Select.ScrollUpButton>
          <Select.Viewport
            style={{
              maxHeight: `min(20rem, max(0px, calc(var(--radix-select-content-available-height) - ${searchable ? "7rem" : "4rem"})))`,
            }}
            className="overflow-y-auto p-1"
          >
            {visibleOptions.map((option) => {
              if (!option.value) return null;
              return (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  textValue={option.label}
                  className="relative flex min-h-10 cursor-default select-none items-center rounded-sm py-2 pl-3 pr-9 text-sm outline-none data-[highlighted]:bg-surface-container data-[highlighted]:text-on-surface data-[state=checked]:bg-primary data-[state=checked]:text-on-primary data-[disabled]:pointer-events-none data-[disabled]:opacity-40"
                >
                  <Select.ItemText>{option.label}</Select.ItemText>
                  <Select.ItemIndicator className="absolute right-3 inline-flex items-center text-primary">
                    <Check aria-hidden="true" size={15} />
                  </Select.ItemIndicator>
                </Select.Item>
              );
            })}
            {!visibleOptions.some((option) => option.value) && (
              <p className="px-3 py-4 text-sm text-on-surface-variant">
                Tidak ada pilihan yang cocok.
              </p>
            )}
          </Select.Viewport>
          <Select.ScrollDownButton className="flex h-7 items-center justify-center bg-surface-container-low text-on-surface-variant">
            <ChevronDown aria-hidden="true" size={16} />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
