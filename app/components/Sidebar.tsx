
import Link from "next/link";

export default function Sidebar() {
  const links = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/expense", label: "Expenses" },
    { href: "/budgets", label: "Budgets" },
    { href: "/emi", label: "EMI" },
    { href: "/settings", label: "Settings" },
  ];

  return (
    <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white p-4 md:block">
      <nav className="space-y-1">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-teal-50 hover:text-teal-700"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}