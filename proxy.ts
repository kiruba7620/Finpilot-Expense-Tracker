import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  COOKIE_NAME,
  verifyAdminSessionToken,
  verifySessionToken,
} from "@/app/lib/session";

export async function proxy(request: NextRequest) {
  if (
    request.nextUrl.pathname.startsWith("/admin/dashboard") ||
    request.nextUrl.pathname.startsWith("/api/admin/users")
  ) {
    const adminSession = await verifyAdminSessionToken(
      request.cookies.get(ADMIN_COOKIE_NAME)?.value,
    );
    if (adminSession) return NextResponse.next();

    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, error: "Super-admin authentication required" },
        { status: 401 },
      );
    }

    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const sessionCookie = request.cookies.get(COOKIE_NAME)?.value;
  const session = await verifySessionToken(sessionCookie);

  if (session) return NextResponse.next();

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json(
      { success: false, error: "Authentication required" },
      { status: 401 },
    );
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/expense/:path*",
    "/expenseform/:path*",
    "/settings/:path*",
    "/budgets/:path*",
    "/emi/:path*",
    "/api/transactions/:path*",
    "/api/dashboard/:path*",
    "/api/budgets/:path*",
    "/api/emis/:path*",
    "/api/categories/:path*",
    "/api/settings/:path*",
    "/api/account/:path*",
    "/admin/dashboard/:path*",
    "/api/admin/users/:path*",
  ],
};
