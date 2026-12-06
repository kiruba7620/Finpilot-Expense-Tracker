import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { loginSchema } from "@/app/lib/validation";
import {
  ADMIN_COOKIE_NAME,
  COOKIE_NAME,
  createAdminSessionToken,
  SESSION_MAX_AGE_SECONDS,
} from "@/app/lib/session";

function constantTimeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) return false;
  return timingSafeEqual(leftBuffer, rightBuffer);
}

export async function POST(request: Request) {
  const configuredEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const configuredPassword = process.env.SUPER_ADMIN_PASSWORD;

  if (!configuredEmail || !configuredPassword) {
    return NextResponse.json(
      { success: false, error: "Super-admin credentials are not configured on the server" },
      { status: 503 },
    );
  }

  const result = loginSchema.safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json({ success: false, error: "Invalid email or password" }, { status: 400 });
  }

  const validEmail = constantTimeEqual(result.data.email, configuredEmail);
  const validPassword = constantTimeEqual(result.data.password, configuredPassword);
  if (!validEmail || !validPassword) {
    return NextResponse.json({ success: false, error: "Invalid email or password" }, { status: 401 });
  }

  const token = await createAdminSessionToken();
  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
