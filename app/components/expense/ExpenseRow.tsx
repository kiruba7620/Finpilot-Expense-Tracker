import type { Expense } from "@/app/types/expense";

type ExpenseRowProps = {
  expense: Expense;
};

export default function ExpenseRow({
  expense,
}: ExpenseRowProps) {
  return (
    <tr className="border-b">

      <td className="p-4">{expense.title}</td>

      <td className="p-4">{expense.category}</td>

      <td className="p-4 font-semibold">
        ₹{expense.amount}
      </td>

      <td className="p-4">{expense.date}</td>

    </tr>
  );
}