"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "@/lib/auth/client";
import { sanitizeText } from "@/lib/security/sanitize";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassInput } from "@/components/glass/glass-input";

export function LoginForm() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);

    const trimmed = sanitizeText(identifier);
    if (!trimmed || !password) {
      setError("Enter both your username or email and password.");
      return;
    }

    setPending(true);
    try {
      const result = trimmed.includes("@")
        ? await signIn.email({ email: trimmed, password })
        : await signIn.username({ username: trimmed, password });

      if (result.error) {
        setError(result.error.message ?? "Invalid username or password.");
        setPending(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to complete sign-in. Verify database and authentication configuration.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <GlassInput
        label="Username or Email"
        name="identifier"
        type="text"
        required
        autoComplete="username"
        placeholder="Username"
        value={identifier}
        onChange={(e) => setIdentifier(e.target.value)}
      />
      <GlassInput
        label="Password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error ? (
        <p
          role="alert"
          className="rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger-text)]"
        >
          {error}
        </p>
      ) : null}
      <div className="pt-1">
        <GlassButton type="submit" variant="primary" loading={pending} className="w-full">
          Sign In
        </GlassButton>
      </div>
    </form>
  );
}
