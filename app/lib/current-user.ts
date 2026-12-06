import { cookies } from "next/headers";
import { connectDB } from "@/app/lib/mongodb";
import User from "@/app/models/users";
import { COOKIE_NAME, verifySessionToken } from "@/app/lib/session";

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const session = await verifySessionToken(cookieStore.get(COOKIE_NAME)?.value);

  if (!session) return null;

  await connectDB();
  const user = await User.findById(session.userId).select("-passwordHash").lean();
  if (!user) return null;

  const heartbeatCutoff = new Date(Date.now() - 60_000);
  if (!user.lastSeenAt || user.lastSeenAt < heartbeatCutoff) {
    await User.updateOne(
      { _id: session.userId },
      { $set: { lastSeenAt: new Date() } },
    );
    user.lastSeenAt = new Date();
  }

  return user;
}
