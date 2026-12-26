"use client";

import {
  BookUser,
  CalendarDays,
  ClipboardList,
  FileOutput,
  LayoutDashboard,
  Menu,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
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
  const requestedPeriod = searchParams.get("periode");
  const period =
    requestedPeriod && /^\d{4}-(0[1-9]|1[0-2])$/.test(requestedPeriod)
      ? requestedPeriod
      : initialPeriod;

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
          className={`inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
            isActive
              ? "bg-secondary-container font-medium text-on-secondary-container"
              : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
          } ${mobile ? "w-full" : ""}`}
        >
          <Icon aria-hidden="true" size={17} strokeWidth={1.8} />
          {label}
        </Link>
      );
    });
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-outline-variant bg-surface print:hidden">
        <div className="mx-auto flex min-h-20 max-w-7xl flex-wrap items-center gap-x-5 gap-y-3 px-5 py-3 sm:px-8 lg:px-12">
          <Link
            href={`/kkp?periode=${encodeURIComponent(period)}`}
            className="flex shrink-0 items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Image
              src="/kic-brand-logo-mark.jpeg"
              alt=""
              width={40}
              height={40}
              className="size-10 rounded-md object-cover"
            />
            <span className="font-display text-lg font-semibold text-primary">
              KIC
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden min-w-0 flex-1 items-center gap-1 lg:flex"
          >
            {renderNavigation()}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <label className="flex items-center gap-2 text-xs text-on-surface-variant">
              <CalendarDays aria-hidden="true" size={15} />
              <span className="hidden xl:inline">Periode</span>
              <input
                type="month"
                aria-label="Periode pemeriksaan"
                value={period}
                onChange={(event) => {
                  const nextPeriod = event.target.value;
                  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(nextPeriod)) {
                    const params = new URLSearchParams(window.location.search);
                    params.set("periode", nextPeriod);
                    router.push(`${pathname}?${params.toString()}`);
                  }
                }}
                className="min-h-10 rounded-md border border-outline-variant bg-surface-container-lowest px-2 font-mono text-xs text-on-surface outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </label>

            <button
              type="button"
              onClick={() => setIsMenuOpen((open) => !open)}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-navigation"
              aria-label={isMenuOpen ? "Tutup navigasi" : "Buka navigasi"}
              className="grid size-10 place-items-center rounded-md text-on-surface-variant hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary lg:hidden"
            >
              {isMenuOpen ? (
                <X aria-hidden="true" size={19} />
              ) : (
                <Menu aria-hidden="true" size={19} />
              )}
            </button>
          </div>

          <div className="hidden shrink-0 items-center gap-3 border-l border-outline-variant pl-4 md:flex">
            <div className="max-w-40 text-right">
              <p className="truncate text-xs font-medium text-on-surface">
                {auditorName}
              </p>
              <p className="truncate font-mono text-[11px] text-on-surface-variant">
                {branchName}
              </p>
            </div>
            <SignOutButton />
          </div>

          {isMenuOpen && (
            <nav
              id="mobile-navigation"
              aria-label="Navigasi utama"
              className="order-last flex w-full flex-col gap-1 border-t border-outline-variant pt-3 lg:hidden"
            >
              {renderNavigation(true)}
              <div className="mt-2 flex items-center justify-between border-t border-outline-variant pt-3 md:hidden">
                <p className="min-w-0 truncate text-xs text-on-surface-variant">
                  {auditorName} · {branchName}
                </p>
                <SignOutButton />
              </div>
            </nav>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10 lg:px-12 print:mx-0 print:max-w-none print:px-0 print:py-0">
        <div className="print:hidden">
          <MasterDataStatus />
        </div>
        {children}
      </main>
    </div>
  );
}
