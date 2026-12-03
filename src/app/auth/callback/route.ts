import { NextResponse } from "next/server";
import {
  LOGIN_AT_COOKIE,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/authSession";
import { createClient } from "@/lib/supabase/server";

/** Exchanges Supabase auth confirmation code for a user session. */
export async function GET(request: Request) {
  const { searchParams, origin, protocol } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const response = NextResponse.redirect(`${origin}${next}`);
      response.cookies.set(LOGIN_AT_COOKIE, String(Date.now()), {
        path: "/",
        maxAge: SESSION_MAX_AGE_SECONDS,
        sameSite: "lax",
        secure: protocol === "https:",
      });
      return response;
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
