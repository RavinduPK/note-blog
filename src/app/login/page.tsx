import { AuthForm } from "@/components/auth/AuthForm";

interface LoginPageProps {
  searchParams: Promise<{ error?: string; reason?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const initialError =
    params.error === "auth_callback_failed"
      ? "Email verification link expired or invalid. Please try signing in or registering again."
      : null;

  const initialInfo =
    params.reason === "session_expired"
      ? "Your 24-hour session has expired. Please sign in again."
      : null;

  return (
    <AuthForm
      supabaseConfigured={supabaseConfigured}
      initialError={initialError}
      initialInfo={initialInfo}
    />
  );
}
