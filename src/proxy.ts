import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Pages anyone can open without signing in.
const PUBLIC_PAGES = ["/", "/login", "/register", "/offline"];

// Optimistic check only (cookie presence). The real session and role checks happen in the DAL.
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_PAGES.includes(pathname) || getSessionCookie(request)) return NextResponse.next();

  const url = new URL("/login", request.url);
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
  // No "already signed in → leave /login" redirect here: a cookie can outlive its session
  // (e.g. a switched-off account), and bouncing on cookie presence alone would loop.
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|manifest.webmanifest|sw.js|icons/|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)",
  ],
};
