"use client";

import { useRouter } from "next/navigation";
import { useToast } from "@/app/components/ToastProvider";

export default function AdminLogoutButton() {
  const router = useRouter();
  const toast = useToast();

  async function logout() {
    try {
      const response = await fetch("/api/admin/auth/logout", { method: "POST" });
      if (!response.ok) {
        toast.error("Admin logout failed", "Please try again.");
        return;
      }
      toast.success("Admin session ended");
      router.replace("/admin/login");
      router.refresh();
    } catch {
      toast.error("Admin logout unavailable", "Check your connection and try again.");
    }
  }

  return (
    <button type="button" onClick={logout} className="rounded-lg border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800">
      Sign out
    </button>
  );
}
