"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useFormValidationToast, useToast } from "@/app/components/ToastProvider";

type Category = { id: string; name: string; type: "income" | "expense" };
type Budget = {
  id: string;
  categoryId: string;
  categoryName: string;
  month: number;
  year: number;
  monthlyLimitPaise: number;
  spentPaise: number;
  remainingPaise: number;
  percentageUsed: number;
  exceeded: boolean;
};

function formatInr(paise: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);
}

export default function BudgetsPage() {
  const toast = useToast();
  const showValidationToast = useFormValidationToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [categoryResponse, budgetResponse] = await Promise.all([
        fetch("/api/categories"),
        fetch(`/api/budgets?month=${Number(period.slice(5, 7))}&year=${period.slice(0, 4)}`),
      ]);
      const categoryData = await categoryResponse.json();
      const budgetData = await budgetResponse.json();
      if (categoryResponse.ok) setCategories(categoryData.data.filter((category: Category) => category.type === "expense"));
      else toast.error("Categories unavailable", categoryData.error || "Please refresh and try again.");
      if (budgetResponse.ok) setBudgets(budgetData.data);
      else toast.error("Budgets unavailable", budgetData.error || "Please refresh and try again.");
    } catch {
      toast.error("Budgets unavailable", "Check your connection and try again.");
    }
  }, [period, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!showValidationToast(event)) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const [year, month] = String(form.get("period")).split("-").map(Number);
    try {
      const response = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: String(form.get("categoryId")),
          monthlyLimitPaise: Math.round(Number(form.get("limit")) * 100),
          month,
          year,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Unable to save budget");
        toast.error("Budget not saved", data.error || "Please review the budget details.");
        return;
      }
      (event.currentTarget).reset();
      toast.success("Budget added", "The monthly spending limit was saved.");
      await load();
    } catch {
      setError("Unable to reach the server");
      toast.error("Budget not saved", "Check your connection and try again.");
    }
  }

  async function remove(id: string) {
    const confirmed = await toast.confirm(
      "Delete this budget?",
      "This monthly spending limit will be permanently removed.",
      "Delete budget",
    );
    if (!confirmed) return;
    try {
      const response = await fetch(`/api/budgets/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json();
        toast.error("Deletion failed", data.error || "Please try again.");
        return;
      }
      toast.success("Budget deleted");
      await load();
    } catch {
      toast.error("Deletion failed", "Check your connection and try again.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-teal-700">Spending limits</p><h1 className="mt-1 text-3xl font-bold">Monthly budgets</h1></div>
        <input type="month" value={period} onChange={(event) => setPeriod(event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2" />
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[340px_1fr]">
        <form
          noValidate
          onSubmit={submit}
          className="h-fit rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-bold">Add budget</h2>
          <div className="mt-5 space-y-4">
            <label className="block text-sm font-semibold">Category<select name="categoryId" required className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2"><option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
            <label className="block text-sm font-semibold">Monthly limit (₹)<input name="limit" type="number" min="0.01" step="0.01" required className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            <label className="block text-sm font-semibold">Month<input name="period" type="month" required defaultValue={period} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <button type="submit" className="w-full rounded-lg bg-teal-600 px-4 py-2.5 font-semibold text-white">Add budget</button>
          </div>
        </form>
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {budgets.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">No budgets for this month.</p> : budgets.map((budget) => (
            <div key={budget.id} className="border-b border-slate-100 p-5 last:border-0">
              <div className="flex justify-between gap-4"><div><p className="font-bold">{budget.categoryName}</p><p className={`mt-1 text-sm ${budget.exceeded ? "text-red-600" : "text-slate-500"}`}>{formatInr(budget.spentPaise)} spent of {formatInr(budget.monthlyLimitPaise)} · {budget.exceeded ? "Exceeded" : `${formatInr(budget.remainingPaise)} remaining`}</p></div><button type="button" onClick={() => remove(budget.id)} className="text-xs font-semibold text-red-600">Delete</button></div>
              <div className="mt-3 h-2 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${budget.exceeded ? "bg-red-500" : "bg-teal-500"}`} style={{ width: `${Math.min(100, budget.percentageUsed)}%` }} /></div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
