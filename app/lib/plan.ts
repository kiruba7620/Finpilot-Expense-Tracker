import Subscription from "@/app/models/subscriptions";

export async function getOrCreateSubscription(userId: unknown) {
  const existing = await Subscription.findOne({ userId });
  if (existing) return existing;

  return Subscription.create({
    userId,
    plan: "free",
    status: "active",
  });
}

export function isFreePlan(subscription: { plan: string }) {
  return subscription.plan !== "pro";
}

export function getFreeHistoryStart(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1));
}
