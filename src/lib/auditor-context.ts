import { jakartaPeriod } from "@/lib/dates";
import type { AuditorProfile } from "@/lib/kic-types";
import { createClient } from "@/lib/supabase/server";

const auditorProfileColumns =
  "user_id, nik_bic, nama_bic, kode_cabang, nama_cabang, area, default_bosm, default_bm, default_ricm";

export async function getAuditorContext() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    return { kind: "auth-error" as const };
  }
  if (!user) {
    return { kind: "unauthenticated" as const };
  }

  const { data: profile, error: profileError } = await supabase
    .from("auditor_profile")
    .select(auditorProfileColumns)
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError) {
    return { kind: "profile-error" as const };
  }
  if (!profile) {
    return { kind: "profile-missing" as const, userId: user.id };
  }

  return {
    kind: "ready" as const,
    profile: profile as AuditorProfile,
    userId: user.id,
    initialPeriod: jakartaPeriod(),
  };
}
