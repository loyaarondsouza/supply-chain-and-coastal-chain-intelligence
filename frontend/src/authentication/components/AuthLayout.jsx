
import { Anchor, Ship, ShieldCheck, Waves } from "lucide-react";

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-eggshell-50 lg:grid lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink-black-950 p-12 text-white lg:flex">
        <div className="absolute -right-28 top-1/4 h-96 w-96 rounded-full bg-deep-space-blue-600/20 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="rounded-xl bg-deep-space-blue-600 p-3">
            <Anchor size={26} />
          </div>
          <div>
            <h1 className="text-xl font-bold">Coastal Chain</h1>
            <p className="text-xs tracking-widest text-blue-slate-300">
              INTELLIGENCE PLATFORM
            </p>
          </div>
        </div>

        <div className="relative">
          <div className="mb-8 flex h-24 w-24 items-center justify-center rounded-3xl border border-white/10 bg-white/5">
            <Ship size={48} className="text-eggshell-300" />
          </div>

          <h2 className="max-w-lg text-5xl font-semibold leading-tight">
            Smarter logistics.
            <span className="block text-eggshell-300">
              Connected coastlines.
            </span>
          </h2>

          <p className="mt-6 max-w-md leading-7 text-blue-slate-200">
            One intelligent platform connecting port authorities,
            shipping companies, and cargo owners.
          </p>

          <div className="mt-12 flex flex-wrap gap-4 text-sm text-blue-slate-200">
            <span className="flex items-center gap-2">
              <Waves size={18} /> Vessel tracking
            </span>
            <span className="flex items-center gap-2">
              <ShieldCheck size={18} /> Risk intelligence
            </span>
          </div>
        </div>

        <p className="relative text-sm text-blue-slate-400">
          Coastal Chain Intelligence
        </p>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Anchor className="text-deep-space-blue-600" />
            <span className="text-xl font-bold text-ink-black-900">
              Coastal Chain
            </span>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
