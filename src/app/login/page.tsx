import type { Metadata } from "next";
import { Suspense } from "react";
import { BrandMark } from "@/components/brand-mark";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import LoginForm from "./login-form";

export const metadata: Metadata = {
  title: "Masuk auditor",
};

type LoginPageProps = {
  searchParams: Promise<{ reason?: string }>;
};

const accessMessages: Record<string, string> = {
  "supabase-config":
    "Aplikasi belum terhubung ke Supabase. Lengkapi konfigurasi environment lokal terlebih dahulu.",
  "auth-check":
    "Sesi belum dapat diverifikasi. Periksa koneksi Supabase lalu coba kembali.",
};

function LoginLoading() {
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <p role="status" className="font-mono text-sm text-on-surface-variant">
        Memuat akses auditor...
      </p>
    </main>
  );
}

async function LoginContent({
  searchParams,
  isConfigured,
}: LoginPageProps & { isConfigured: boolean }) {
  const { reason } = await searchParams;

  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <section className="w-full max-w-sm rounded-lg border border-outline-variant bg-surface-container-lowest p-7 sm:p-8">
        <header className="mb-8 flex flex-col items-center text-center">
          <BrandMark
            alt="Mark KIC"
            size={56}
            priority
            className="mb-4 size-14 rounded-lg"
          />
          <p className="font-display text-2xl font-semibold text-primary">KIC</p>
          <p className="mt-1 font-mono text-xs text-on-surface-variant">
            Kertas Kerja Internal Control
          </p>
          <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-secondary">
            Akses auditor tunggal
          </p>
        </header>

        <ThemeSwitcher className="mb-5" />
        <h1 className="mb-5 font-display text-headline-md text-on-surface">
          Masuk ke ruang kerja
        </h1>
        <LoginForm
          isConfigured={isConfigured}
          accessMessage={reason ? accessMessages[reason] : undefined}
        />

        <p className="mt-7 border-t border-outline-variant pt-4 text-center text-xs leading-5 text-on-surface-variant">
          Ruang kerja pribadi untuk pemeriksaan cabang.
        </p>
      </section>
    </main>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  const isConfigured = Boolean(getSupabasePublicEnv());

  return (
    <Suspense fallback={<LoginLoading />}>
      <LoginContent searchParams={searchParams} isConfigured={isConfigured} />
    </Suspense>
  );
}
