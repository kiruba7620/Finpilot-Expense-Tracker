"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/app/components/ToastProvider";

type Summary = {
  month: string;
  incomePaise: number;
  expensesPaise: number;
  remainingPaise: number;
  savingsPaise: number;
  savingsPercentage: number;
  trend: Array<{ month: string; label: string; amountPaise: number }>;
  categorySpending: Array<{ categoryId: string; name: string; amountPaise: number }>;
  recentTransactions: Array<{
    id: string;
    title: string;
    type: "income" | "expense";
    amountPaise: number;
    date: string;
    categoryName: string;
  }>;
  emiCommitmentsPaise: number;
  upcomingEmis: Array<{ id: string; title: string; amountPaise: number; dueDate: string }>;
  budgetUsage: Array<{
    id: string;
    categoryName: string;
    limitPaise: number;
    spentPaise: number;
    remainingPaise: number;
    percentageUsed: number;
    exceeded: boolean;
  }>;
};

function formatInr(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function DashboardPage() {
  const toast = useToast();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/dashboard/summary?month=${month}`);
      const data = await response.json();
      if (response.ok) setSummary(data.data);
      else {
        setError(data.error || "Unable to load dashboard");
        toast.error("Dashboard unavailable", data.error || "Please try again.");
      }
    } catch {
      setError("Unable to reach the server");
      toast.error("Dashboard unavailable", "Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [month, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSummary();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSummary]);

  const maxTrend = summary
    ? Math.max(...summary.trend.map((item) => item.amountPaise), 1)
    : 1;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-teal-700">Financial overview</p>
          <h1 className="mt-1 text-3xl font-bold">Dashboard</h1>
        </div>
        <input
          type="month"
          value={month}
          onChange={(event) => setMonth(event.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2"
        />
      </div>

      {error && <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {loading ? (
        <p className="mt-8 text-sm text-slate-500">Loading financial summary...</p>
      ) : summary ? (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Monthly income", value: formatInr(summary.incomePaise), accent: "text-teal-700" },
              { label: "Monthly expenses", value: formatInr(summary.expensesPaise), accent: "text-slate-950" },
              { label: "Remaining balance", value: formatInr(summary.remainingPaise), accent: summary.remainingPaise >= 0 ? "text-teal-700" : "text-red-600" },
              { label: "Savings", value: `${formatInr(summary.savingsPaise)} · ${summary.savingsPercentage}%`, accent: "text-teal-700" },
              { label: "Active EMI commitments", value: formatInr(summary.emiCommitmentsPaise), accent: "text-slate-950" },
            ].map((card) => (
              <section key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">{card.label}</p>
                <p className={`mt-3 text-2xl font-bold ${card.accent}`}>{card.value}</p>
              </section>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold">Monthly expense trend</h2>
              <div className="mt-6 flex h-52 items-end gap-3">
                {summary.trend.map((item) => (
                  <div key={item.month} className="flex h-full flex-1 flex-col justify-end">
                    <div className="mb-2 text-center text-xs text-slate-500">{formatInr(item.amountPaise)}</div>
                    <div
                      className="min-h-1 w-full rounded-t-md bg-teal-500"
                      style={{ height: `${Math.max(4, (item.amountPaise / maxTrend) * 160)}px` }}
                      title={`${item.month}: ${formatInr(item.amountPaise)}`}
                    />
                    <div className="mt-2 text-center text-xs font-semibold text-slate-500">{item.label}</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold">Category spending</h2>
              {summary.categorySpending.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500">No expense categories for this month.</p>
              ) : (
                <div className="mt-5 space-y-4">
                  {summary.categorySpending.map((category) => (
                    <div key={category.categoryId}>
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{category.name}</span>
                        <span className="text-slate-500">{formatInr(category.amountPaise)}</span>
                      </div>
                      <div className="mt-2 h-2 rounded-full bg-slate-100">
                        <div
                          className="h-2 rounded-full bg-teal-500"
                          style={{ width: `${summary.expensesPaise ? Math.max(3, (category.amountPaise / summary.expensesPaise) * 100) : 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold">Upcoming EMI due dates</h2>
              {summary.upcomingEmis.length === 0 ? (
                <p className="mt-5 text-sm text-slate-500">No active EMI commitments.</p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {summary.upcomingEmis.map((emi) => (
                    <div key={emi.id} className="flex items-center justify-between py-3">
                      <div><p className="font-semibold">{emi.title}</p><p className="mt-1 text-xs text-slate-500">{new Date(emi.dueDate).toLocaleDateString("en-IN")}</p></div>
                      <p className="font-bold">{formatInr(emi.amountPaise)}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold">Budget usage</h2>
              {summary.budgetUsage.length === 0 ? (
                <p className="mt-5 text-sm text-slate-500">No budgets set for this month.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {summary.budgetUsage.map((budget) => (
                    <div key={budget.id}>
                      <div className="flex justify-between text-sm"><span className="font-semibold">{budget.categoryName}</span><span className={budget.exceeded ? "text-red-600" : "text-slate-500"}>{budget.exceeded ? "Exceeded" : `${formatInr(budget.remainingPaise)} left`}</span></div>
                      <div className="mt-2 h-2 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${budget.exceeded ? "bg-red-500" : "bg-teal-500"}`} style={{ width: `${Math.min(100, budget.percentageUsed)}%` }} /></div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-bold">Recent transactions</h2>
            </div>
            {summary.recentTransactions.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No transactions recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-slate-500">
                    <tr><th className="px-5 py-3">Title</th><th className="px-5 py-3">Category</th><th className="px-5 py-3">Date</th><th className="px-5 py-3 text-right">Amount</th></tr>
                  </thead>
                  <tbody>
                    {summary.recentTransactions.map((transaction) => (
                      <tr key={transaction.id} className="border-t border-slate-100">
                        <td className="px-5 py-3 font-semibold">{transaction.title}</td>
                        <td className="px-5 py-3 text-slate-500">{transaction.categoryName}</td>
                        <td className="px-5 py-3 text-slate-500">{new Date(transaction.date).toLocaleDateString("en-IN")}</td>
                        <td className={`px-5 py-3 text-right font-bold ${transaction.type === "income" ? "text-teal-700" : ""}`}>
                          {transaction.type === "income" ? "+" : "-"}{formatInr(transaction.amountPaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}