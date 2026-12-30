import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AppShell } from "@/app/(workspace)/app-shell";
import { SignOutButton } from "@/app/(workspace)/sign-out-button";
import { BrandMark } from "@/components/brand-mark";
import type { AuditorProfile } from "@/lib/kic-types";
import { getAuditorContext } from "@/lib/auditor-context";
import { jakartaPeriod } from "@/lib/dates";
import { SettingsClient } from "./settings-client";

export const metadata: Metadata = {
  title: "Profil & Kamus",
};

function SettingsLoading() {
  return (
    <main
      role="status"
      className="grid min-h-screen place-items-center font-mono text-sm text-on-surface-variant"
    >
      Memuat profil dan kamus...
    </main>
  );
}

async function SettingsContent() {
  await connection();
  const context = await getAuditorContext();

  if (context.kind === "auth-error") {
    return (
      <main
        role="alert"
        className="mx-auto mt-16 max-w-xl rounded-md border border-error/30 bg-error-container p-5 text-sm text-on-error-container"
      >
        Sesi auditor gagal diverifikasi. Periksa koneksi Supabase lalu masuk
        kembali.
      </main>
    );
  }
  if (context.kind === "unauthenticated") redirect("/login");
  if (context.kind === "profile-error") {
    return (
      <main
        role="alert"
        className="mx-auto mt-16 max-w-xl rounded-md border border-error/30 bg-error-container p-5 text-sm text-on-error-container"
      >
        Profil auditor gagal dimuat. Pastikan schema Supabase dan policy RLS
        sudah diterapkan.
      </main>
    );
  }

  const profile = (context.kind === "ready"
    ? context.profile
    : null) as AuditorProfile | null;
  const userId =
    context.kind === "ready" || context.kind === "profile-missing"
      ? context.userId
      : null;
  const settings = userId ? (
    <SettingsClient profile={profile} userId={userId} />
  ) : null;

  return profile ? (
    <AppShell
      branchName={`${profile.kode_cabang} · ${profile.nama_cabang}`}
      auditorName={profile.nama_bic}
      initialPeriod={
        context.kind === "ready" ? context.initialPeriod : jakartaPeriod()
      }
    >
      {settings}
    </AppShell>
  ) : (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-5 py-10 sm:px-8">
      <header className="flex items-center justify-between border-b border-outline-variant pb-5">
        <div className="flex items-center gap-3">
          <BrandMark size={40} className="size-10" />
          <div>
            <p className="font-display text-lg font-semibold text-primary">
              KIC
            </p>
            <p className="font-mono text-xs text-on-surface-variant">
              Penyiapan ruang kerja
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SignOutButton />
        </div>
      </header>
      {settings}
    </main>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsLoading />}>
      <SettingsContent />
    </Suspense>
  );
}
