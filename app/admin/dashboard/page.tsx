"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/app/components/ToastProvider";

type AdminData = {
  totalUsers: number;
  activeUsers: number;
  activeWindowMinutes: number;
  users: Array<{
    id: string;
    name: string;
    email: string;
    createdAt: string;
    lastSeenAt: string | null;
    active: boolean;
  }>;
};

export default function AdminDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/users", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) {
        toast.error("Unable to load users", result.error || "Please sign in again.");
        return;
      }
      setData(result.data);
    } catch {
      toast.error("Dashboard unavailable", "Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 0);
    const interval = window.setInterval(() => { void refresh(); }, 60_000);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
    };
  }, [refresh]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">Super admin</p>
          <h1 className="mt-1 text-3xl font-bold">User activity</h1>
          <p className="mt-2 text-sm text-slate-500">Active means seen within the last {data?.activeWindowMinutes ?? 5} minutes.</p>
        </div>
        <button type="button" onClick={() => void refresh()} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50">Refresh</button>
      </div>

      {loading ? (
        <p className="mt-8 text-sm text-slate-500">Loading user activity…</p>
      ) : data ? (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Total registered users</p>
              <p className="mt-2 text-3xl font-bold">{data.totalUsers}</p>
            </section>
            <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
              <p className="text-sm text-emerald-800">Currently active</p>
              <p className="mt-2 text-3xl font-bold text-emerald-950">{data.activeUsers}</p>
            </section>
          </div>
          <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-bold">User accounts</h2>
              <p className="mt-1 text-xs text-slate-500">Showing at most 100 most recently active accounts.</p>
            </div>
            {data.users.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">No registered users yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr><th className="px-5 py-3">User</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Joined</th><th className="px-5 py-3">Last seen</th></tr>
                  </thead>
                  <tbody>
                    {data.users.map((user) => (
                      <tr key={user.id} className="border-t border-slate-100">
                        <td className="px-5 py-4"><p className="font-semibold">{user.name}</p><p className="mt-1 text-xs text-slate-500">{user.email}</p></td>
                        <td className="px-5 py-4"><span className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-bold ${user.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}><span className={`h-1.5 w-1.5 rounded-full ${user.active ? "bg-emerald-500" : "bg-slate-400"}`} />{user.active ? "Active" : "Offline"}</span></td>
                        <td className="px-5 py-4 text-slate-600">{new Date(user.createdAt).toLocaleDateString("en-IN")}</td>
                        <td className="px-5 py-4 text-slate-600">{user.lastSeenAt ? new Date(user.lastSeenAt).toLocaleString("en-IN") : "Never"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <p className="mt-8 text-sm text-slate-500">No activity data available.</p>
      )}
    </div>
  );
}
