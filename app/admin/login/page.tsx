"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormValidationToast, useToast } from "@/app/components/ToastProvider";

export default function AdminLoginPage() {
  const router = useRouter();
  const toast = useToast();
  const showValidationToast = useFormValidationToast();
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!showValidationToast(event)) return;
    setPending(true);
    try {
      const formData = new FormData(event.currentTarget);
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        toast.error("Admin sign-in failed", result.error || "Check your credentials.");
        return;
      }

      toast.success("Admin access granted");
      router.replace("/admin/dashboard");
      router.refresh();
    } catch {
      toast.error("Admin sign-in unavailable", "Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-white shadow-2xl">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-teal-400">Restricted access</p>
        <h1 className="mt-3 text-2xl font-bold">Super-admin sign in</h1>
        <p className="mt-2 text-sm text-slate-400">Use the credentials configured by the server administrator.</p>
        <form noValidate onSubmit={submit} className="mt-8 space-y-5">
          <label className="block text-sm font-semibold text-slate-200">
            Admin email
            <input name="email" type="email" required autoComplete="username" className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-white" />
          </label>
          <label className="block text-sm font-semibold text-slate-200">
            Password
            <input name="password" type="password" required autoComplete="current-password" className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-white" />
          </label>
          <button type="submit" disabled={pending} className="w-full rounded-lg bg-teal-500 px-4 py-3 font-bold text-slate-950 disabled:opacity-60">
            {pending ? "Verifying..." : "Sign in to admin"}
          </button>
        </form>
        <Link href="/login" className="mt-6 inline-block text-sm text-slate-400 hover:text-white">Return to user sign in</Link>
      </div>
    </main>
  );
}
