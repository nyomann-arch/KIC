import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "./app-shell";
import { QueryProviders } from "./providers";

function WorkspaceLoading() {
  return (
    <main
      role="status"
      className="grid min-h-screen place-items-center font-mono text-sm text-on-surface-variant"
    >
      Memeriksa akses auditor...
    </main>
  );
}

async function WorkspaceContent({
  children,
}: {
  children: React.ReactNode;
}) {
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

  const { data: profile, error: profileError } = await supabase
    .from("auditor_profile")
    .select("nama_bic, kode_cabang, nama_cabang")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError) {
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
  if (!profile) redirect("/settings");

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
  const initialPeriod = `${periodParts.year}-${periodParts.month}`;

  return (
    <QueryProviders>
      <AppShell
        branchName={`${profile.kode_cabang} · ${profile.nama_cabang}`}
        auditorName={profile.nama_bic}
        initialPeriod={initialPeriod}
      >
        {children}
      </AppShell>
    </QueryProviders>
  );
}

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <WorkspaceContent>{children}</WorkspaceContent>
    </Suspense>
  );
}
