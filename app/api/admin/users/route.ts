import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/app/lib/session";
import { cookies } from "next/headers";
import User from "@/app/models/users";

const ACTIVE_WINDOW_MS = 5 * 60 * 1000;

export async function GET() {
  const cookieStore = await cookies();
  const adminSession = await verifyAdminSessionToken(
    cookieStore.get(ADMIN_COOKIE_NAME)?.value,
  );
  if (!adminSession) {
    return NextResponse.json({ success: false, error: "Super-admin authentication required" }, { status: 401 });
  }

  await connectDB();
  const activeSince = new Date(Date.now() - ACTIVE_WINDOW_MS);
  const [totalUsers, activeUsers, users] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ lastSeenAt: { $gte: activeSince } }),
    User.find({})
      .select("name email createdAt lastSeenAt")
      .sort({ lastSeenAt: -1, createdAt: -1 })
      .limit(100)
      .lean(),
  ]);

  return NextResponse.json({
    success: true,
    data: {
      totalUsers,
      activeUsers,
      activeWindowMinutes: 5,
      users: users.map((user) => ({
        id: String(user._id),
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        lastSeenAt: user.lastSeenAt || null,
        active: Boolean(user.lastSeenAt && user.lastSeenAt >= activeSince),
      })),
    },
  });
}
