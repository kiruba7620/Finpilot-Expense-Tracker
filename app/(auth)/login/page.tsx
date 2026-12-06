"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormValidationToast, useToast } from "@/app/components/ToastProvider";

export default function Login() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const toast = useToast();
  const showValidationToast = useFormValidationToast();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!showValidationToast(event)) return;
    setError("");
    setPending(true);

    try {
      const form = new FormData(event.currentTarget);
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Unable to log in");
        toast.error("Sign in failed", data.error || "Please check your credentials.");
        return;
      }

      toast.success("Welcome back", "You have signed in successfully.");
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(next && next.startsWith("/") ? next : "/dashboard");
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
      toast.error("Sign in unavailable", "Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/" className="mb-8 block text-xl font-bold">
          FinPilot
        </Link>
        <h1 className="text-2xl font-bold">Welcome back</h1>
        <p className="mt-2 text-sm text-slate-500">Sign in to your financial dashboard.</p>
        <form
          noValidate
          onSubmit={handleSubmit}
          className="mt-8 space-y-5"
        >
          <label className="block text-sm font-semibold text-slate-700">
            Email
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Password
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg bg-teal-600 px-4 py-3 font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
          >
            {pending ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          New to FinPilot?{" "}
          <Link href="/register" className="font-semibold text-teal-700">
            Create account
          </Link>
        </p>
        <p className="mt-5 text-center text-xs text-slate-400">
          Administrator? <Link href="/admin/login" className="font-semibold text-slate-600 hover:text-teal-700">Super-admin sign in</Link>
        </p>
      </div>
    </main>
  );
}