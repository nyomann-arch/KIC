import Image from "next/image";
import { SignOutButton } from "@/app/(workspace)/sign-out-button";

export default function SetupPage() {
  return (
    <main className="mx-auto grid min-h-screen w-full max-w-5xl place-items-center px-5 py-12">
      <section className="w-full max-w-2xl border-y border-outline-variant py-8 sm:py-10">
        <div className="flex items-center gap-3">
          <Image
            src="/kic-brand-logo-mark.jpeg"
            alt=""
            width={40}
            height={40}
            className="size-10 rounded-md object-cover"
          />
          <div>
            <p className="font-display text-lg font-semibold text-primary">KIC</p>
            <p className="font-mono text-xs text-on-surface-variant">
              Penyiapan ruang kerja
            </p>
          </div>
        </div>
        <p className="mt-10 font-mono text-xs uppercase tracking-[0.16em] text-secondary">
          Profil auditor belum tersedia
        </p>
        <h1 className="mt-3 font-display text-headline-lg text-on-surface">
          Selesaikan penyiapan profil
        </h1>
        <p className="mt-4 max-w-xl text-body-md leading-7 text-on-surface-variant">
          Akun berhasil diverifikasi. Form profil cabang dan kamus akan
          diselesaikan pada Milestone 4. Setelah profil tersimpan, ruang kerja
          KIC dapat dibuka.
        </p>
        <div className="mt-8">
          <SignOutButton />
        </div>
      </section>
    </main>
  );
}
