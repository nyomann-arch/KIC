"use client";

import { LogOut, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton({
  labelClassName = "",
}: {
  labelClassName?: string;
}) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string>();

  async function signOut() {
    setError(undefined);
    setIsSigningOut(true);
    try {
      const { error: signOutError } = await createClient().auth.signOut();
      if (signOutError) {
        setError("Tidak dapat mengakhiri sesi. Coba kembali.");
        return;
      }
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi layanan autentikasi.");
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={signOut}
        disabled={isSigningOut}
        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-3 text-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
      >
        {isSigningOut ? (
          <LoaderCircle className="animate-spin" aria-hidden="true" size={16} />
        ) : (
          <LogOut aria-hidden="true" size={16} />
        )}
        <span className={labelClassName}>Keluar</span>
      </button>
      {error && (
        <p role="alert" className="mt-1 max-w-48 text-xs text-error">
          {error}
        </p>
      )}
    </div>
  );
}
