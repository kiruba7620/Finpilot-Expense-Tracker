"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useFormValidationToast, useToast } from "@/app/components/ToastProvider";

type Category = {
  id: string;
  name: string;
  type: "income" | "expense";
  isDefault: boolean;
};

type Transaction = {
  id: string;
  title: string;
  type: "income" | "expense";
  amountPaise: number;
  categoryId: string;
  category?: { name: string };
  date: string;
  notes?: string;
};

function formatInr(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

export default function ExpensePage() {
  const toast = useToast();
  const showValidationToast = useFormValidationToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [type, setType] = useState<"income" | "expense">("expense");
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadCategories = useCallback(async () => {
    try {
      const response = await fetch("/api/categories");
      const data = await response.json();
      if (response.ok) setCategories(data.data);
      else toast.error("Categories unavailable", data.error || "Please refresh and try again.");
    } catch {
      toast.error("Categories unavailable", "Check your connection and try again.");
    }
  }, [toast]);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ month, page: String(page), limit: "25" });
      if (search) params.set("search", search);
      const response = await fetch(`/api/transactions?${params}`);
      const data = await response.json();
      if (response.ok) {
        setTransactions(data.data);
        setPages(data.pagination.pages || 1);
      } else {
        setError(data.error || "Unable to load transactions");
        toast.error("Transactions unavailable", data.error || "Please refresh and try again.");
      }
    } catch {
      setError("Unable to reach the server");
      toast.error("Transactions unavailable", "Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [month, page, search, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCategories();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadCategories]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTransactions();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadTransactions]);

  async function submitTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!showValidationToast(event)) return;
    setError("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    const rupees = Number(formData.get("amount"));
    const date = String(formData.get("date"));

    const payload = {
      title: String(formData.get("title")),
      type: String(formData.get("type")),
      amountPaise: Math.round(rupees * 100),
      categoryId: String(formData.get("categoryId")),
      date: new Date(`${date}T12:00:00.000Z`).toISOString(),
      notes: String(formData.get("notes") || ""),
    };

    try {
      const response = await fetch(
        editingId ? `/api/transactions/${editingId}` : "/api/transactions",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Unable to save transaction");
        toast.error("Transaction not saved", data.error || "Please review the form.");
        return;
      }

      form.reset();
      setEditingId(null);
      toast.success(editingId ? "Transaction updated" : "Transaction added", `${payload.title} was saved successfully.`);
      await loadTransactions();
    } catch {
      setError("Unable to reach the server");
      toast.error("Transaction not saved", "Check your connection and try again.");
    }
  }

  function editTransaction(transaction: Transaction) {
    setEditingId(transaction.id);
    setType(transaction.type);
    const form = document.getElementById("transaction-form") as HTMLFormElement | null;
    if (!form) return;
    (form.elements.namedItem("title") as HTMLInputElement).value = transaction.title;
    (form.elements.namedItem("amount") as HTMLInputElement).value = String(transaction.amountPaise / 100);
    (form.elements.namedItem("categoryId") as HTMLSelectElement).value = transaction.categoryId;
    (form.elements.namedItem("date") as HTMLInputElement).value = transaction.date.slice(0, 10);
    (form.elements.namedItem("notes") as HTMLTextAreaElement).value = transaction.notes || "";
  }

  async function deleteTransaction(id: string) {
    const confirmed = await toast.confirm(
      "Delete transaction?",
      "This transaction will be permanently removed from your records.",
      "Delete transaction",
    );
    if (!confirmed) return;
    try {
      const response = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json();
        setError(data.error || "Unable to delete transaction");
        toast.error("Deletion failed", data.error || "Please try again.");
        return;
      }
      toast.success("Transaction deleted");
      await loadTransactions();
    } catch {
      toast.error("Deletion failed", "Check your connection and try again.");
    }
  }

  const filteredCategories = categories.filter((category) => category.type === type);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-teal-700">Transactions</p>
          <h1 className="mt-1 text-3xl font-bold">Income & expenses</h1>
        </div>
        <input
          type="month"
          value={month}
          onChange={(event) => { setMonth(event.target.value); setPage(1); }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2"
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[340px_1fr]">
        <form
          id="transaction-form"
          noValidate
          onSubmit={submitTransaction}
          className="h-fit rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-bold">{editingId ? "Edit transaction" : "Add transaction"}</h2>
          <div className="mt-5 space-y-4">
            <label className="block text-sm font-semibold">
              Title
              <input name="title" required maxLength={120} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-semibold">
                Type
                <select name="type" value={type} onChange={(event) => setType(event.target.value as "income" | "expense")} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2">
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </label>
              <label className="text-sm font-semibold">
                Amount (₹)
                <input name="amount" type="number" required min="0.01" step="0.01" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
            </div>
            <label className="block text-sm font-semibold">
              Category
              <select name="categoryId" required className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2">
                <option value="">Select category</option>
                {filteredCategories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Date
              <input name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="block text-sm font-semibold">
              Notes
              <textarea name="notes" maxLength={1000} rows={3} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <button type="submit" className="w-full rounded-lg bg-teal-600 px-4 py-2.5 font-semibold text-white hover:bg-teal-700">
              {editingId ? "Save changes" : "Add transaction"}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); (document.getElementById("transaction-form") as HTMLFormElement)?.reset(); }} className="w-full text-sm font-semibold text-slate-500">
                Cancel editing
              </button>
            )}
          </div>
        </form>

        <section className="min-w-0">
          <div className="mb-4">
            <input
              type="search"
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder="Search transactions"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
            />
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {loading ? (
              <p className="p-6 text-sm text-slate-500">Loading transactions...</p>
            ) : transactions.length === 0 ? (
              <div className="p-10 text-center">
                <p className="font-semibold">No transactions this month</p>
                <p className="mt-1 text-sm text-slate-500">Add income or an expense to get started.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-left text-slate-500">
                    <tr><th className="px-4 py-3">Title</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Date</th><th className="px-4 py-3 text-right">Amount</th><th className="px-4 py-3" /></tr>
                  </thead>
                  <tbody>
                    {transactions.map((transaction) => (
                      <tr key={transaction.id} className="border-b border-slate-100 last:border-0">
                        <td className="px-4 py-3 font-semibold">{transaction.title}</td>
                        <td className="px-4 py-3 text-slate-500">{transaction.category?.name || "Other"}</td>
                        <td className="px-4 py-3 text-slate-500">{new Date(transaction.date).toLocaleDateString("en-IN")}</td>
                        <td className={`px-4 py-3 text-right font-bold ${transaction.type === "income" ? "text-teal-700" : "text-slate-900"}`}>{transaction.type === "income" ? "+" : "-"}{formatInr(transaction.amountPaise)}</td>
                        <td className="px-4 py-3 text-right">
                          <button type="button" onClick={() => editTransaction(transaction)} className="mr-3 text-xs font-semibold text-teal-700">Edit</button>
                          <button type="button" onClick={() => deleteTransaction(transaction.id)} className="text-xs font-semibold text-red-600">Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {pages > 1 && (
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)} className="rounded border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40">Previous</button>
              <span className="px-2 py-1.5 text-sm text-slate-500">{page} / {pages}</span>
              <button type="button" disabled={page === pages} onClick={() => setPage((value) => value + 1)} className="rounded border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40">Next</button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}