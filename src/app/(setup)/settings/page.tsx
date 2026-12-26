import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AppShell } from "@/app/(workspace)/app-shell";
import { QueryProviders } from "@/app/(workspace)/providers";
import { SignOutButton } from "@/app/(workspace)/sign-out-button";
import { BrandMark } from "@/components/brand-mark";
import { ThemeSwitcher } from "@/components/theme-switcher";
import type { AuditorProfile } from "@/lib/kic-types";
import { createClient } from "@/lib/supabase/server";
import { SettingsClient } from "./settings-client";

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
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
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
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("auditor_profile")
    .select(
      "user_id, nik_bic, nama_bic, kode_cabang, nama_cabang, area, default_bosm, default_bm, default_ricm",
    )
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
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

  const profile = data as AuditorProfile | null;
  const periodParts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  })
    .formatToParts(new Date())
    .reduce<Record<string, string>>((parts, part) => {
      if (part.type === "year" || part.type === "month") {
        parts[part.type] = part.value;
      }
      return parts;
    }, {});

  const settings = (
    <SettingsClient profile={profile} userId={user.id} />
  );

  return (
    <QueryProviders>
      {profile ? (
        <AppShell
          branchName={`${profile.kode_cabang} · ${profile.nama_cabang}`}
          auditorName={profile.nama_bic}
          initialPeriod={`${periodParts.year}-${periodParts.month}`}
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
              <ThemeSwitcher />
              <SignOutButton />
            </div>
          </header>
          {settings}
        </main>
      )}
    </QueryProviders>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsLoading />}>
      <SettingsContent />
    </Suspense>
  );
}
