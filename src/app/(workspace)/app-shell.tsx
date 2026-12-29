"use client";

import {
  BookUser,
  CalendarDays,
  ClipboardList,
  FileOutput,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { BrandMark } from "@/components/brand-mark";
import { MonthField } from "@/components/date-field";
import { toggleSidebarCollapsed } from "@/lib/sidebar";
import { SignOutButton } from "./sign-out-button";
import { useMasterData } from "./providers";

const navigation = [
  { href: "/kkp", label: "Kertas Kerja", Icon: ClipboardList },
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/print/konfirmasi", label: "Konfirmasi & Export", Icon: FileOutput },
  { href: "/settings", label: "Profil & Kamus", Icon: BookUser },
];

type AppShellProps = {
  children: React.ReactNode;
  branchName: string;
  auditorName: string;
  initialPeriod: string;
};

const periodInputClass =
  "min-h-10 w-[9.2rem] max-w-full rounded-md border border-outline-variant bg-surface-container-lowest px-2 font-mono text-xs text-on-surface outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 lg:w-full";

function MasterDataStatus() {
  const { data, error, isLoading } = useMasterData();

  if (error) {
    return (
      <p
        role="alert"
        className="mb-6 rounded-md border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
      >
        {error.message} Pastikan schema, seed, koneksi Supabase, dan policy RLS
        sudah benar.
      </p>
    );
  }

  if (isLoading) {
    return (
      <p
        role="status"
        className="mb-6 flex items-center gap-2 font-mono text-xs text-on-surface-variant"
      >
        <span className="size-2 animate-pulse rounded-full bg-secondary" />
        Memuat kamus master...
      </p>
    );
  }

  const total =
    (data?.controls.length ?? 0) +
    (data?.riskNames.length ?? 0) +
    (data?.employees.length ?? 0) +
    (data?.lookups.length ?? 0);

  return (
    <p role="status" className="mb-6 font-mono text-xs text-on-surface-variant">
      {total} baris master tersedia
    </p>
  );
}

function subscribeSidebar(onStoreChange: () => void) {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-sidebar"],
  });
  return () => observer.disconnect();
}

function sidebarIsCollapsed() {
  return document.documentElement.dataset.sidebar === "collapsed";
}

export function AppShell({
  children,
  branchName,
  auditorName,
  initialPeriod,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [periodOpen, setPeriodOpen] = useState(false);
  const sidebarCollapsed = useSyncExternalStore(
    subscribeSidebar,
    sidebarIsCollapsed,
    () => false,
  );
  const requestedPeriod = searchParams.get("periode");
  const period =
    requestedPeriod && /^\d{4}-(0[1-9]|1[0-2])$/.test(requestedPeriod)
      ? requestedPeriod
      : initialPeriod;

  useEffect(() => {
    if (!periodOpen) return;
    function closeOnPointer(event: MouseEvent) {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-period-popover]")) return;
      setPeriodOpen(false);
    }
    document.addEventListener("mousedown", closeOnPointer);
    return () => document.removeEventListener("mousedown", closeOnPointer);
  }, [periodOpen]);

  function changePeriod(nextPeriod: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(nextPeriod)) return;
    const params = new URLSearchParams(window.location.search);
    params.set("periode", nextPeriod);
    router.push(`${pathname}?${params.toString()}`);
    setPeriodOpen(false);
  }

  function renderNavigation(mobile = false) {
    return navigation.map(({ href, label, Icon }) => {
      const isActive =
        pathname === href || (href !== "/kkp" && pathname.startsWith(`${href}/`));
      const destination = new URLSearchParams({ periode: period });
      return (
        <Link
          key={href}
          href={`${href}?${destination.toString()}`}
          onClick={() => setIsMenuOpen(false)}
          aria-current={isActive ? "page" : undefined}
          title={label}
          className={`nav-link inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary ${
            isActive
              ? "bg-secondary-container font-medium text-on-secondary-container"
              : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
          } ${mobile ? "w-full" : ""}`}
        >
          <Icon aria-hidden="true" size={17} strokeWidth={1.8} className="shrink-0" />
          <span className={mobile ? undefined : "sidebar-label"}>{label}</span>
        </Link>
      );
    });
  }

  const periodField = (
    <MonthField
      value={period}
      onValueChange={changePeriod}
      ariaLabel="Periode pemeriksaan"
      className={periodInputClass}
    />
  );

  return (
    <div className="app-frame min-h-screen">
      <aside className="sidebar fixed inset-y-0 left-0 z-40 hidden w-[var(--sidebar-width)] flex-col border-r border-outline-variant bg-surface lg:flex print:hidden">
        <div className="flex h-full flex-col gap-4 overflow-y-auto px-3 py-4">
          <div className="group relative flex min-h-10 items-center gap-2.5 rounded-sm px-1">
            <Link
              href={`/kkp?periode=${encodeURIComponent(period)}`}
              title="KIC"
              className="nav-link flex min-h-10 items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-primary"
            >
              <BrandMark size={40} className="size-10 shrink-0" />
              <span className="sidebar-label font-display text-lg font-semibold text-primary">
                KIC
              </span>
            </Link>
            {sidebarCollapsed ? (
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                aria-label="Luaskan sidebar"
                title="Luaskan sidebar"
                className="absolute -top-1.5 left-1/2 z-10 grid size-8 -translate-x-1/2 place-items-center rounded-md border border-outline-variant bg-surface-container-lowest text-on-surface-variant opacity-0 shadow-sm transition-[opacity,background-color,color] duration-150 hover:bg-surface-container hover:text-on-surface focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-70 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <PanelLeftOpen aria-hidden="true" size={16} />
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                aria-label="Ciutkan sidebar"
                title="Ciutkan sidebar"
                className="ml-auto grid size-9 shrink-0 place-items-center rounded-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus-visible:outline-2 focus-visible:outline-primary"
              >
                <PanelLeftClose aria-hidden="true" size={17} />
              </button>
            )}
          </div>

          <nav aria-label="Navigasi utama" className="grid gap-1">
            {renderNavigation()}
          </nav>

          <div className="period-expanded px-1">
            <label className="grid gap-1.5 text-xs text-on-surface-variant">
              <span className="sidebar-label inline-flex items-center gap-2">
                <CalendarDays aria-hidden="true" size={15} />
                Periode
              </span>
              {periodField}
            </label>
          </div>

          <div data-period-popover className="period-collapsed relative">
            <button
              type="button"
              aria-label="Periode pemeriksaan"
              aria-expanded={periodOpen}
              title={`Periode ${period}`}
              onClick={() => setPeriodOpen((open) => !open)}
              className="grid size-10 w-full place-items-center rounded-md text-on-surface-variant hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary"
            >
              <CalendarDays aria-hidden="true" size={17} />
            </button>
            {periodOpen && (
              <div className="nav-panel absolute left-full top-0 z-50 ml-2 rounded-md border border-outline-variant bg-surface p-2 shadow-lg">
                {periodField}
              </div>
            )}
          </div>

          <div className="mt-auto grid gap-3 border-t border-outline-variant pt-3">
            <div className="sidebar-label px-1">
              <p className="truncate text-xs font-medium text-on-surface">{auditorName}</p>
              <p className="truncate font-mono text-[11px] text-on-surface-variant">
                {branchName}
              </p>
            </div>
            <SignOutButton labelClassName="sidebar-label" />
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface lg:hidden print:hidden">
        <div className="flex min-h-14 items-center gap-2 px-3">
          <Link
            href={`/kkp?periode=${encodeURIComponent(period)}`}
            className="flex shrink-0 items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-primary"
          >
            <BrandMark size={40} className="size-10" />
            <span className="hidden font-display text-lg font-semibold text-primary min-[420px]:inline">
              KIC
            </span>
          </Link>
          <label className="ml-auto min-w-0">{periodField}</label>
          <button
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={isMenuOpen ? "Tutup navigasi" : "Buka navigasi"}
            className="grid size-10 shrink-0 place-items-center rounded-md text-on-surface-variant hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary"
          >
            {isMenuOpen ? (
              <X aria-hidden="true" size={19} />
            ) : (
              <Menu aria-hidden="true" size={19} />
            )}
          </button>
        </div>
        {isMenuOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Navigasi utama"
            className="nav-panel max-h-[calc(100vh-3.5rem)] overflow-y-auto border-t border-outline-variant px-3 py-3"
          >
            <div className="grid gap-1">{renderNavigation(true)}</div>
            <div className="mt-3 grid gap-3 border-t border-outline-variant pt-3">
              <p className="truncate text-xs text-on-surface-variant">
                {auditorName} · {branchName}
              </p>
              <SignOutButton />
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10 lg:px-12 print:mx-0 print:max-w-none print:px-0 print:py-0">
        <div className="print:hidden">
          <MasterDataStatus />
        </div>
        <div key={pathname} className="page-enter">
          {children}
        </div>
      </main>
    </div>
  );
}
