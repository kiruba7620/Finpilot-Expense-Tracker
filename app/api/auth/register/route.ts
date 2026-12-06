import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import User from "@/app/models/users";
import Subscription from "@/app/models/subscriptions";
import { registerSchema } from "@/app/lib/validation";
import { ADMIN_COOKIE_NAME, COOKIE_NAME, createSessionToken, SESSION_MAX_AGE_SECONDS } from "@/app/lib/session";

export async function POST(request: Request) {
  const result = registerSchema.safeParse(await request.json());

  if (!result.success) {
    return NextResponse.json(
      { success: false, error: "Invalid registration data", details: result.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  await connectDB();
  const existingUser = await User.findOne({ email: result.data.email }).select("_id");

  if (existingUser) {
    return NextResponse.json(
      { success: false, error: "An account with this email already exists" },
      { status: 409 },
    );
  }

  const passwordHash = await bcrypt.hash(result.data.password, 12);
  const user = await User.create({
    name: result.data.name,
    email: result.data.email,
    passwordHash,
    lastSeenAt: new Date(),
  });
  await Subscription.create({
    userId: user._id,
    plan: "free",
    status: "active",
  });

  const token = await createSessionToken(String(user._id));
  const response = NextResponse.json(
    {
      success: true,
      data: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        currency: user.currency,
      },
    },
    { status: 201 },
  );
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
