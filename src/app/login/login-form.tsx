"use client";

import { z } from "zod";
import { Eye, EyeOff, LoaderCircle, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

const credentialsSchema = z.object({
  email: z.email("Masukkan alamat email yang valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

type LoginFormProps = {
  isConfigured: boolean;
  accessMessage?: string;
};

export default function LoginForm({
  isConfigured,
  accessMessage,
}: LoginFormProps) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);
    setFieldErrors({});

    const formData = new FormData(event.currentTarget);
    const result = credentialsSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      setFieldErrors({
        email: errors.email?.[0],
        password: errors.password?.[0],
      });
      return;
    }

    if (!isConfigured) {
      setFormError(
        "Supabase belum dikonfigurasi. Masukkan URL dan publishable/anon key di environment lokal.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword(result.data);

      if (error) {
        setFormError("Email atau kata sandi tidak sesuai.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setFormError("Layanan masuk tidak dapat dijangkau. Coba kembali nanti.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      {accessMessage && (
        <p
          role="alert"
          className="rounded-md border border-alert-er-text/30 bg-alert-er-bg px-3 py-2.5 text-sm leading-5 text-alert-er-text"
        >
          {accessMessage}
        </p>
      )}
      {formError && (
        <p
          role="alert"
          className="rounded-md border border-error/30 bg-error-container px-3 py-2.5 text-sm leading-5 text-on-error-container"
        >
          {formError}
        </p>
      )}

      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-label-sm text-on-surface-variant"
        >
          Email auditor
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? "email-error" : undefined}
          className="w-full rounded-md border border-outline bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface outline-none transition-colors placeholder:text-on-surface-variant/70 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:opacity-60"
        />
        {fieldErrors.email && (
          <p id="email-error" className="mt-1 text-xs text-error">
            {fieldErrors.email}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block text-label-sm text-on-surface-variant"
        >
          Kata sandi
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
            className="w-full rounded-md border border-outline bg-surface-container-lowest px-3 py-2.5 pr-11 text-sm text-on-surface outline-none transition-colors placeholder:text-on-surface-variant/70 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:opacity-60"
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={
              showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
            }
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-md text-on-surface-variant hover:text-on-surface focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-primary"
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" size={18} />
            ) : (
              <Eye aria-hidden="true" size={18} />
            )}
          </button>
        </div>
        {fieldErrors.password && (
          <p id="password-error" className="mt-1 text-xs text-error">
            {fieldErrors.password}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting || !isConfigured}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-label-lg text-on-primary transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? (
          <LoaderCircle className="animate-spin" aria-hidden="true" size={18} />
        ) : (
          <LogIn aria-hidden="true" size={18} />
        )}
        <span>{isSubmitting ? "Memeriksa akses..." : "Masuk ke Kertas Kerja"}</span>
      </button>
    </form>
  );
}
