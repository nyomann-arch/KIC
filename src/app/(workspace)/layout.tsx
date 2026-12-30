import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAuditorContext } from "@/lib/auditor-context";
import { AppShell } from "./app-shell";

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
  if (context.kind === "profile-missing") redirect("/settings");

  return (
    <AppShell
      branchName={`${context.profile.kode_cabang} · ${context.profile.nama_cabang}`}
      auditorName={context.profile.nama_bic}
      initialPeriod={context.initialPeriod}
    >
      {children}
    </AppShell>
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
