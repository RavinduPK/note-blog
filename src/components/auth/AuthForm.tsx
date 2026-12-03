"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { setClientLoginCookie } from "@/lib/authSession";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "register";

interface AuthFormProps {
  supabaseConfigured: boolean;
  initialError?: string | null;
  initialInfo?: string | null;
}

/** Calm Login & Registration card styled to match CyberVault Light/Dark themes. */
export function AuthForm({
  supabaseConfigured,
  initialError,
  initialInfo,
}: AuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError ?? "");
  const [infoMessage, setInfoMessage] = useState(initialInfo ?? "");

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError("");
    setInfoMessage("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfoMessage("");

    if (!supabaseConfigured) {
      setError(
        "Supabase environment variables are not configured yet (.env.local / Vercel)."
      );
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError("Please enter both email and password.");
      return;
    }

    if (mode === "register") {
      if (password.length < 6) {
        setError("Password must be at least 6 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }
        setClientLoginCookie();
        router.push("/");
        router.refresh();
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: fullName.trim() || undefined,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        setClientLoginCookie();
        router.push("/");
        router.refresh();
      } else {
        setInfoMessage(
          "Account created! Please check your email inbox to confirm your address, then sign in."
        );
        setPassword("");
        setConfirmPassword("");
      }
    } catch {
      setError("Unable to reach authentication service. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#f7faf8] px-4 py-10 text-[#14281d] transition-colors dark:bg-[#0b1410] dark:text-[#e5f0ea]">
      <div className="absolute top-5 right-5">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eef7f1] text-[#1f7a53] ring-1 ring-[#d7ebdf] dark:bg-[#172b21] dark:text-[#4cc38a] dark:ring-[#264234]">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#14281d] dark:text-[#e5f0ea]">
            CyberVault
          </h1>
          <p className="mt-1 text-sm text-[#5c7266] dark:text-[#93ab9e]">
            {mode === "login"
              ? "Sign in to access your private notes"
              : "Create your personal notes workspace"}
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-3xl border border-[#dcebe1] bg-white p-6 shadow-[0_14px_40px_-16px_rgba(16,42,27,0.12)] sm:p-7 dark:border-[#203429] dark:bg-[#121f19] dark:shadow-[0_20px_50px_-16px_rgba(0,0,0,0.55)]">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 rounded-2xl border border-[#e6efe9] bg-[#f4faf6] p-1 dark:border-[#1e3227] dark:bg-[#0e1914]">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`rounded-xl py-2 text-xs font-semibold transition-colors ${
                mode === "login"
                  ? "bg-white text-[#14281d] shadow-2xs dark:bg-[#182d22] dark:text-[#e5f0ea]"
                  : "text-[#5c7266] hover:text-[#14281d] dark:text-[#86a192] dark:hover:text-[#e5f0ea]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`rounded-xl py-2 text-xs font-semibold transition-colors ${
                mode === "register"
                  ? "bg-white text-[#14281d] shadow-2xs dark:bg-[#182d22] dark:text-[#e5f0ea]"
                  : "text-[#5c7266] hover:text-[#14281d] dark:text-[#86a192] dark:hover:text-[#e5f0ea]"
              }`}
            >
              Create Account
            </button>
          </div>

          {!supabaseConfigured && (
            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
              Supabase keys not found. Add{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
              to <code className="font-mono">.env.local</code> or Vercel
              Environment Variables.
            </div>
          )}

          {infoMessage && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#b9dcc7] bg-[#eef7f1] p-3.5 text-xs text-[#17593b] dark:border-[#2c4f3c] dark:bg-[#183024] dark:text-[#74dca8]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{infoMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "register" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#375143] dark:text-[#b4cabe]">
                  Display Name{" "}
                  <span className="text-[#8ba094] dark:text-[#6d8779]">
                    (optional)
                  </span>
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7d9387]" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Kalhara"
                    className="w-full rounded-xl border border-[#dcebe1] bg-[#fbfdfc] py-2.5 pr-3.5 pl-10 text-sm text-[#14281d] placeholder:text-[#98aba0] focus:border-[#1f7a53] focus:bg-white focus:ring-2 focus:ring-[#dff2e6] focus:outline-none dark:border-[#243a2e] dark:bg-[#0e1914] dark:text-[#e5f0ea] dark:placeholder:text-[#658072] dark:focus:border-[#397c5a] dark:focus:bg-[#111e18] dark:focus:ring-[#193326]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#375143] dark:text-[#b4cabe]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7d9387]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#dcebe1] bg-[#fbfdfc] py-2.5 pr-3.5 pl-10 text-sm text-[#14281d] placeholder:text-[#98aba0] focus:border-[#1f7a53] focus:bg-white focus:ring-2 focus:ring-[#dff2e6] focus:outline-none dark:border-[#243a2e] dark:bg-[#0e1914] dark:text-[#e5f0ea] dark:placeholder:text-[#658072] dark:focus:border-[#397c5a] dark:focus:bg-[#111e18] dark:focus:ring-[#193326]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#375143] dark:text-[#b4cabe]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7d9387]" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === "register"
                      ? "At least 6 characters"
                      : "Enter your password"
                  }
                  className="w-full rounded-xl border border-[#dcebe1] bg-[#fbfdfc] py-2.5 pr-10 pl-10 text-sm text-[#14281d] placeholder:text-[#98aba0] focus:border-[#1f7a53] focus:bg-white focus:ring-2 focus:ring-[#dff2e6] focus:outline-none dark:border-[#243a2e] dark:bg-[#0e1914] dark:text-[#e5f0ea] dark:placeholder:text-[#658072] dark:focus:border-[#397c5a] dark:focus:bg-[#111e18] dark:focus:ring-[#193326]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-[#7d9387] hover:text-[#14281d] dark:hover:text-[#e5f0ea]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {mode === "register" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#375143] dark:text-[#b4cabe]">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7d9387]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full rounded-xl border border-[#dcebe1] bg-[#fbfdfc] py-2.5 pr-3.5 pl-10 text-sm text-[#14281d] placeholder:text-[#98aba0] focus:border-[#1f7a53] focus:bg-white focus:ring-2 focus:ring-[#dff2e6] focus:outline-none dark:border-[#243a2e] dark:bg-[#0e1914] dark:text-[#e5f0ea] dark:placeholder:text-[#658072] dark:focus:border-[#397c5a] dark:focus:bg-[#111e18] dark:focus:ring-[#193326]"
                  />
                </div>
              </div>
            )}

            {error && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#1f7a53] py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#186242] disabled:opacity-60 dark:bg-[#2a8f62] dark:hover:bg-[#247b54]"
            >
              {loading
                ? mode === "login"
                  ? "Signing in..."
                  : "Creating account..."
                : mode === "login"
                  ? "Sign In"
                  : "Create Account"}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-[#6a8175] dark:text-[#7d9688]">
          Each account has its own private categories and notes protected by
          Row Level Security.
        </p>
      </div>
    </div>
  );
}
