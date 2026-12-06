"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormValidationToast, useToast } from "@/app/components/ToastProvider";

export default function RegisterPage() {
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
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Unable to create account");
        toast.error("Registration failed", data.error || "Please review your details.");
        return;
      }

      toast.success("Account created", "Welcome to FinPilot.");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
      toast.error("Registration unavailable", "Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/" className="mb-8 block text-xl font-bold">
          FinPilot
        </Link>
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="mt-2 text-sm text-slate-500">Start managing your salary and expenses.</p>
        <form
          noValidate
          onSubmit={handleSubmit}
          className="mt-8 space-y-5"
        >
          <label className="block text-sm font-semibold text-slate-700">
            Name
            <input name="name" required minLength={2} maxLength={80} autoComplete="name" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Email
            <input name="email" type="email" required autoComplete="email" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Password
            <input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
            <span className="mt-1 block text-xs font-normal text-slate-500">At least 8 characters, with a letter and number.</span>
          </label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={pending} className="w-full rounded-lg bg-teal-600 px-4 py-3 font-semibold text-white hover:bg-teal-700 disabled:opacity-60">
            {pending ? "Creating account..." : "Create account"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account? <Link href="/login" className="font-semibold text-teal-700">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
