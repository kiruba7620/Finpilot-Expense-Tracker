export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <span className="text-xl font-bold">FinPilot</span>
        <div className="flex items-center gap-3">
          <a href="/login" className="px-3 py-2 text-sm font-semibold">Sign in</a>
          <a href="/register" className="rounded-lg bg-teal-500 px-4 py-2.5 text-sm font-bold text-slate-950">Get started</a>
        </div>
      </nav>
      <section className="mx-auto grid max-w-6xl gap-12 px-6 py-24 md:grid-cols-[1.1fr_.9fr] md:items-center">
        <div>
          <p className="mb-5 text-sm font-bold uppercase tracking-[0.2em] text-teal-400">Personal finance for India</p>
          <h1 className="max-w-2xl text-5xl font-bold leading-tight md:text-6xl">Know where your salary goes.</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">Plan your spending, track recurring commitments, and understand how much you can save each month.</p>
          <div className="mt-8 flex gap-3">
            <a href="/register" className="rounded-lg bg-teal-500 px-5 py-3 font-bold text-slate-950">Create free account</a>
            <a href="/login" className="rounded-lg border border-slate-700 px-5 py-3 font-semibold">Sign in</a>
          </div>
        </div>
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
          <p className="text-sm text-slate-400">Monthly overview</p>
          <p className="mt-3 text-4xl font-bold">₹50,000</p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-800 p-4"><p className="text-xs text-slate-400">Expenses</p><p className="mt-2 text-xl font-bold">₹20,000</p></div>
            <div className="rounded-xl bg-teal-950 p-4"><p className="text-xs text-teal-300">Available</p><p className="mt-2 text-xl font-bold">₹30,000</p></div>
          </div>
        </div>
      </section>
    </main>
  );
}