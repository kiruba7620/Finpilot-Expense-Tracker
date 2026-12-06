import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import User from "@/app/models/users";
import { loginSchema } from "@/app/lib/validation";
import { ADMIN_COOKIE_NAME, COOKIE_NAME, createSessionToken, SESSION_MAX_AGE_SECONDS } from "@/app/lib/session";

export async function POST(request: Request) {
  const result = loginSchema.safeParse(await request.json());

  if (!result.success) {
    return NextResponse.json(
      { success: false, error: "Invalid login data" },
      { status: 400 },
    );
  }

  await connectDB();
  const user = await User.findOne({ email: result.data.email }).select("+passwordHash");

  if (!user || !(await bcrypt.compare(result.data.password, user.passwordHash))) {
    return NextResponse.json(
      { success: false, error: "Invalid email or password" },
      { status: 401 },
    );
  }

  user.lastSeenAt = new Date();
  await user.save();
  const token = await createSessionToken(String(user._id));
  const response = NextResponse.json({
    success: true,
    data: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      currency: user.currency,
    },
  });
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
