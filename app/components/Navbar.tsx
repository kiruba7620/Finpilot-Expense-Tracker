"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/app/components/ToastProvider";

export default function Navbar() {
  const router = useRouter();
  const toast = useToast();

  async function logout() {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        toast.error("Logout failed", "Please try again.");
        return;
      }
      toast.success("Signed out", "You have been logged out safely.");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Logout unavailable", "Check your connection and try again.");
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:px-8">
      <div className="flex h-16 items-center justify-between">
        <Link href="/dashboard" className="text-xl font-bold text-slate-950">
          FinPilot
        </Link>
        <div className="flex items-center gap-2">
          <nav className="mr-2 flex md:hidden">
            <Link href="/expense" className="rounded px-2 py-2 text-sm font-semibold text-slate-600">Expenses</Link>
            <Link href="/settings" className="rounded px-2 py-2 text-sm font-semibold text-slate-600">Settings</Link>
          </nav>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
