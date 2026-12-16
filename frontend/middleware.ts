import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_ROUTES = ["/login", "/api/auth", "/approach", "/dimensions", "/playbooks"];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const sessionToken =
    request.cookies.get("next-auth.session-token")?.value ||
    request.cookies.get("__Secure-next-auth.session-token")?.value ||
    request.cookies.get("authjs.session-token")?.value ||
    request.cookies.get("__Secure-authjs.session-token")?.value;

  const isPublicRoute =
    pathname === "/" || PUBLIC_ROUTES.some((route) => pathname.startsWith(route));

  if (!sessionToken && !isPublicRoute) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (sessionToken && pathname === "/login") {
    const cb = request.nextUrl.searchParams.get("callbackUrl");
    const target = cb && cb.startsWith("/") ? cb : "/dashboard";
    return NextResponse.redirect(new URL(target, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2|woff|ttf|ico|css|js)$).*)",
  ],
};
