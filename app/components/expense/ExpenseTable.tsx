import ExpenseRow from "./ExpenseRow";
import { Expense } from "@/app/types/expense";
type ExpenseTableProps = {
  expenses: Expense[];
};

export default function ExpenseTable({ expenses }: ExpenseTableProps) {
  return (
    <div className="mt-8 rounded-lg border bg-white shadow-sm">

      <table className="w-full">

        <thead>

          <tr className="bg-gray-100">

            <th className="p-4 text-left">Title</th>

            <th className="p-4 text-left">Category</th>

            <th className="p-4 text-left">Amount</th>

            <th className="p-4 text-left">Date</th>

          </tr>

        </thead>

        <tbody>

          {expenses.map((expense) => (
            <ExpenseRow
              key={expense.id}
              expense={expense}
            />
          ))}

        </tbody>

      </table>

    </div>
  );
}