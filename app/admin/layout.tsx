import Link from "next/link";
import AdminLogoutButton from "@/app/components/AdminLogoutButton";

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-800 bg-slate-950 px-5 text-white md:px-8">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between">
          <Link href="/admin/dashboard" className="font-bold">FinPilot <span className="text-teal-400">Admin</span></Link>
          <AdminLogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-7xl p-4 md:p-8">{children}</main>
    </div>
  );
}
