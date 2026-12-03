import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  isSessionExpired,
  LOGIN_AT_COOKIE,
  resolveLoginTimestampMs,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/authSession";

const PUBLIC_PATHS = ["/login", "/auth/callback"];

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: Array<{
          name: string;
          value: string;
          options: CookieOptions;
        }>
      ) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isPublicPath = PUBLIC_PATHS.some((path) => pathname.startsWith(path));

  if (user) {
    const loginCookie = request.cookies.get(LOGIN_AT_COOKIE)?.value;
    const loginTimestampMs = resolveLoginTimestampMs(
      loginCookie,
      user.last_sign_in_at
    );

    if (isSessionExpired(loginTimestampMs)) {
      await supabase.auth.signOut();

      if (pathname.startsWith("/login")) {
        supabaseResponse.cookies.set(LOGIN_AT_COOKIE, "", {
          path: "/",
          maxAge: 0,
          sameSite: "lax",
        });
        return supabaseResponse;
      }

      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      redirectUrl.searchParams.set("reason", "session_expired");
      const redirectResponse = NextResponse.redirect(redirectUrl);

      for (const cookie of supabaseResponse.cookies.getAll()) {
        redirectResponse.cookies.set(cookie);
      }
      redirectResponse.cookies.set(LOGIN_AT_COOKIE, "", {
        path: "/",
        maxAge: 0,
        sameSite: "lax",
      });
      return redirectResponse;
    }

    if (!loginCookie) {
      supabaseResponse.cookies.set(
        LOGIN_AT_COOKIE,
        String(loginTimestampMs ?? Date.now()),
        {
          path: "/",
          maxAge: SESSION_MAX_AGE_SECONDS,
          sameSite: "lax",
          secure: request.nextUrl.protocol === "https:",
        }
      );
    }
  }

  if (!user && !isPublicPath) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    return NextResponse.redirect(redirectUrl);
  }

  if (user && pathname.startsWith("/login")) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/";
    return NextResponse.redirect(redirectUrl);
  }

  return supabaseResponse;
}
