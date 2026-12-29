import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

function redirect(
  request: NextRequest,
  pathname: string,
  search?: string,
  response?: NextResponse,
) {
  const destination = request.nextUrl.clone();
  destination.pathname = pathname;
  destination.search = search ?? "";
  const redirectResponse = NextResponse.redirect(destination);
  response?.cookies.getAll().forEach(({ name, value, ...options }) => {
    redirectResponse.cookies.set(name, value, options);
  });
  return redirectResponse;
}

export async function proxy(request: NextRequest) {
  const isLogin = request.nextUrl.pathname === "/login";
  const env = getSupabasePublicEnv();

  if (!env) {
    return isLogin
      ? NextResponse.next()
      : redirect(request, "/login", "?reason=supabase-config");
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (isLogin && user) {
    return redirect(request, "/", undefined, response);
  }

  if (error) {
    return isLogin
      ? response
      : redirect(request, "/login", "?reason=auth-check");
  }

  if (!user && !isLogin) {
    return redirect(request, "/login", "?reason=unauthenticated", response);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|serwist|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
