"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useFormValidationToast, useToast } from "@/app/components/ToastProvider";

type Emi = {
  id: string;
  title: string;
  loanType: string;
  monthlyAmountPaise: number;
  dueDay: number;
  startDate: string;
  totalMonths: number;
  remainingMonths: number;
  isActive: boolean;
};

function formatInr(paise: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);
}

export default function EmiPage() {
  const toast = useToast();
  const showValidationToast = useFormValidationToast();
  const [emis, setEmis] = useState<Emi[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadEmis = useCallback(async () => {
    try {
      const response = await fetch("/api/emis");
      const data = await response.json();
      if (response.ok) setEmis(data.data);
      else toast.error("EMIs unavailable", data.error || "Please refresh and try again.");
    } catch {
      toast.error("EMIs unavailable", "Check your connection and try again.");
    }
  }, [toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadEmis(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadEmis]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!showValidationToast(event)) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = {
      title: String(form.get("title")),
      loanType: String(form.get("loanType")),
      monthlyAmountPaise: Math.round(Number(form.get("amount")) * 100),
      dueDay: Number(form.get("dueDay")),
      startDate: new Date(`${form.get("startDate")}T12:00:00.000Z`).toISOString(),
      totalMonths: Number(form.get("totalMonths")),
      remainingMonths: Number(form.get("remainingMonths")),
      isActive: true,
    };
    try {
      const response = await fetch(editingId ? `/api/emis/${editingId}` : "/api/emis", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Unable to save EMI");
        toast.error("EMI not saved", data.error || "Please review the EMI details.");
        return;
      }
      (event.currentTarget).reset();
      setEditingId(null);
      toast.success(editingId ? "EMI updated" : "EMI added", `${payload.title} was saved successfully.`);
      await loadEmis();
    } catch {
      setError("Unable to reach the server");
      toast.error("EMI not saved", "Check your connection and try again.");
    }
  }

  async function remove(id: string) {
    const confirmed = await toast.confirm(
      "Delete this EMI?",
      "This EMI commitment will be permanently removed.",
      "Delete EMI",
    );
    if (!confirmed) return;
    try {
      const response = await fetch(`/api/emis/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json();
        toast.error("Deletion failed", data.error || "Please try again.");
        return;
      }
      toast.success("EMI deleted");
      await loadEmis();
    } catch {
      toast.error("Deletion failed", "Check your connection and try again.");
    }
  }

  function edit(emi: Emi) {
    setEditingId(emi.id);
    const form = document.getElementById("emi-form") as HTMLFormElement;
    (form.elements.namedItem("title") as HTMLInputElement).value = emi.title;
    (form.elements.namedItem("loanType") as HTMLInputElement).value = emi.loanType;
    (form.elements.namedItem("amount") as HTMLInputElement).value = String(emi.monthlyAmountPaise / 100);
    (form.elements.namedItem("dueDay") as HTMLInputElement).value = String(emi.dueDay);
    (form.elements.namedItem("startDate") as HTMLInputElement).value = emi.startDate.slice(0, 10);
    (form.elements.namedItem("totalMonths") as HTMLInputElement).value = String(emi.totalMonths);
    (form.elements.namedItem("remainingMonths") as HTMLInputElement).value = String(emi.remainingMonths);
  }

  const monthlyTotal = emis.filter((emi) => emi.isActive).reduce((total, emi) => total + emi.monthlyAmountPaise, 0);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-teal-700">Commitments</p><h1 className="mt-1 text-3xl font-bold">EMI</h1></div>
        <div className="text-right"><p className="text-sm text-slate-500">Active monthly EMI</p><p className="text-2xl font-bold">{formatInr(monthlyTotal)}</p></div>
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[340px_1fr]">
        <form
          id="emi-form"
          noValidate
          onSubmit={submit}
          className="h-fit rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-bold">{editingId ? "Edit EMI" : "Add EMI"}</h2>
          <div className="mt-5 space-y-4">
            <label className="block text-sm font-semibold">Name<input name="title" required maxLength={120} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            <label className="block text-sm font-semibold">Loan type<input name="loanType" required maxLength={80} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-semibold">Monthly amount (₹)<input name="amount" type="number" min="0.01" step="0.01" required className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
              <label className="text-sm font-semibold">Due day<input name="dueDay" type="number" min="1" max="31" required className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            </div>
            <label className="block text-sm font-semibold">Start date<input name="startDate" type="date" required className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-semibold">Total months<input name="totalMonths" type="number" min="1" max="600" required className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
              <label className="text-sm font-semibold">Remaining<input name="remainingMonths" type="number" min="0" max="600" required className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            </div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <button type="submit" className="w-full rounded-lg bg-teal-600 px-4 py-2.5 font-semibold text-white">{editingId ? "Save changes" : "Add EMI"}</button>
            {editingId && <button type="button" onClick={() => { setEditingId(null); (document.getElementById("emi-form") as HTMLFormElement)?.reset(); }} className="w-full text-sm font-semibold text-slate-500">Cancel editing</button>}
          </div>
        </form>
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {emis.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">No EMI commitments yet.</p> : emis.map((emi) => (
            <div key={emi.id} className="flex items-center justify-between border-b border-slate-100 p-5 last:border-0">
              <div><p className="font-bold">{emi.title}</p><p className="mt-1 text-sm text-slate-500">{emi.loanType} · Due day {emi.dueDay} · {emi.remainingMonths} months left</p></div>
              <div className="text-right"><p className="font-bold">{formatInr(emi.monthlyAmountPaise)}</p><button type="button" onClick={() => edit(emi)} className="mr-3 mt-2 text-xs font-semibold text-teal-700">Edit</button><button type="button" onClick={() => remove(emi.id)} className="text-xs font-semibold text-red-600">Delete</button></div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
