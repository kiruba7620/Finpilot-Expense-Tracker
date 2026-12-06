"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormValidationToast, useToast } from "@/app/components/ToastProvider";

type Settings = {
  name: string;
  email: string;
  currency: "INR";
  monthlySalaryPaise: number;
  salaryCreditDay: number | null;
};

export default function SettingsPage() {
  const router = useRouter();
  const toast = useToast();
  const showValidationToast = useFormValidationToast();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [plan, setPlan] = useState<"free" | "pro">("free");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetch("/api/settings")
        .then((response) => response.json())
        .then((data) => {
          if (data.success) setSettings(data.data);
          else {
            setError(data.error || "Unable to load settings");
            toast.error("Settings unavailable", data.error || "Please refresh and try again.");
          }
        })
        .catch(() => toast.error("Settings unavailable", "Check your connection and try again."));
      void fetch("/api/subscription")
        .then((response) => response.json())
        .then((data) => {
          if (data.success) setPlan(data.data.plan);
          else toast.error("Plan unavailable", data.error || "Please refresh and try again.");
        })
        .catch(() => toast.error("Plan unavailable", "Check your connection and try again."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!showValidationToast(event)) return;
    setError("");
    setSaved(false);
    const form = new FormData(event.currentTarget);
    const salaryCreditDay = form.get("salaryCreditDay");
    const payload: Record<string, unknown> = {
      name: String(form.get("name")),
      currency: "INR",
      monthlySalaryPaise: Math.round(Number(form.get("salary")) * 100),
    };
    if (salaryCreditDay) payload.salaryCreditDay = Number(salaryCreditDay);
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Unable to save settings");
        toast.error("Settings not saved", data.error || "Please review your details.");
        return;
      }
      setSettings(data.data);
      setSaved(true);
      toast.success("Settings saved", "Your profile and salary preferences were updated.");
    } catch {
      setError("Unable to reach the server");
      toast.error("Settings not saved", "Check your connection and try again.");
    }
  }

  async function exportData() {
    try {
      const response = await fetch("/api/account/export");
      if (!response.ok) {
        toast.error("Export failed", "Please try again.");
        return;
      }
      const data = await response.blob();
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "finpilot-export.json";
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Data export started", "Your JSON export is downloading.");
    } catch {
      toast.error("Export failed", "Check your connection and try again.");
    }
  }

  async function deleteAccount() {
    const confirmed = await toast.confirm(
      "Delete your account?",
      "This permanently deletes your account and all associated financial records. This action cannot be undone.",
      "Delete my account",
    );
    if (!confirmed) return;
    try {
      const response = await fetch("/api/account/delete", { method: "POST" });
      if (response.ok) {
        toast.success("Account deleted", "All associated account data was removed.");
        router.push("/");
        router.refresh();
      } else {
        setError("Unable to delete account");
        toast.error("Deletion failed", "Please try again.");
      }
    } catch {
      toast.error("Deletion failed", "Check your connection and try again.");
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold">Settings</h1>
      {settings ? (
        <form
          noValidate
          onSubmit={save}
          className="mt-8 rounded-2xl border border-slate-200 bg-white p-6"
        >
          <h2 className="text-lg font-bold">Salary & profile</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold">
              Name
              <input name="name" defaultValue={settings.name} required minLength={2} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="text-sm font-semibold">
              Email
              <input value={settings.email} disabled className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-500" />
            </label>
            <label className="text-sm font-semibold">
              Monthly take-home salary (₹)
              <input name="salary" type="number" min="0" step="0.01" defaultValue={(settings.monthlySalaryPaise / 100).toFixed(2)} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="text-sm font-semibold">
              Salary credit day
              <input name="salaryCreditDay" type="number" min="1" max="31" defaultValue={settings.salaryCreditDay || ""} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
          </div>
          {error && <p role="alert" className="mt-5 text-sm text-red-600">{error}</p>}
          {saved && <p role="status" className="mt-5 text-sm text-teal-700">Settings saved.</p>}
          <button type="submit" className="mt-6 rounded-lg bg-teal-600 px-5 py-2.5 font-semibold text-white">Save settings</button>
        </form>
      ) : (
        <p className="mt-8 text-sm text-slate-500">Loading settings...</p>
      )}
      {settings && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">Current plan</p>
              <p className="mt-1 text-lg font-bold capitalize">{plan} plan</p>
              {plan === "free" ? (
                <p className="mt-2 max-w-xl text-sm text-slate-500">Free includes 100 transactions per month, 5 budgets per month, and 3 months of history.</p>
              ) : (
                <p className="mt-2 max-w-xl text-sm text-slate-500">Pro plan limits are currently disabled.</p>
              )}
            </div>
            {plan === "free" && (
              <button type="button" disabled className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-400" title="Payments are not enabled in this MVP">
                Upgrade · ₹79/month
              </button>
            )}
          </div>
        </section>
      )}
      {settings && (
        <section className="mt-6 rounded-2xl border border-red-200 bg-white p-6">
          <h2 className="text-lg font-bold">Privacy & account</h2>
          <p className="mt-2 text-sm text-slate-500">Download your records or permanently delete this account and all associated financial data.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={exportData} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold">Export data</button>
            <button type="button" onClick={deleteAccount} className="rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-700">Delete account</button>
          </div>
        </section>
      )}
    </div>
  );
}
