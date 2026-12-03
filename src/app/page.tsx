import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { SAMPLE_CATEGORIES, SAMPLE_NOTES } from "@/data/mockNotes";
import {
  isSessionExpired,
  LOGIN_AT_COOKIE,
  resolveLoginTimestampMs,
  SESSION_MAX_AGE_MS,
} from "@/lib/authSession";
import { createClient } from "@/lib/supabase/server";
import type { Category, Note } from "@/types/note";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (!supabaseConfigured) {
    return (
      <DashboardClient
        initialNotes={SAMPLE_NOTES}
        initialCategories={SAMPLE_CATEGORIES}
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const cookieStore = await cookies();
  const loginTimestampMs = resolveLoginTimestampMs(
    cookieStore.get(LOGIN_AT_COOKIE)?.value,
    user.last_sign_in_at
  );

  if (isSessionExpired(loginTimestampMs)) {
    await supabase.auth.signOut();
    redirect("/login?reason=session_expired");
  }

  const sessionExpiresAt =
    (loginTimestampMs ?? Date.now()) + SESSION_MAX_AGE_MS;

  const [categoriesResult, notesResult] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .order("created_at", { ascending: true }),
    supabase
      .from("notes")
      .select("*, category:categories(*)")
      .order("is_pinned", { ascending: false })
      .order("updated_at", { ascending: false }),
  ]);

  const dbWarning =
    categoriesResult.error || notesResult.error
      ? "Database tables are not ready yet. Run supabase/schema.sql in your Supabase SQL Editor to enable saving notes."
      : null;

  const userName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : null;

  return (
    <DashboardClient
      initialNotes={(notesResult.data as Note[]) ?? []}
      initialCategories={(categoriesResult.data as Category[]) ?? []}
      userId={user.id}
      userEmail={user.email ?? null}
      userName={userName}
      sessionExpiresAt={sessionExpiresAt}
      dbWarning={dbWarning}
    />
  );
}
