import { BuildingMark } from './AuthComponents'

function FormBrand() {
  return (
    <div className="mb-8 flex items-center gap-3">
      <div className="relative">
        <img
          src="/logo.png"
          alt="College Room Management System logo"
          className="h-12 w-12 object-contain drop-shadow-lg shadow-black/20"
        />
        <div className="absolute inset-0 rounded-full bg-[#0f766e]/20 blur-xl opacity-60" />
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0f766e]">
          CRMS Faculty
        </p>
        <p className="text-sm font-bold leading-tight text-[#0f172a] tracking-tight">
          College Room Management System
        </p>
      </div>
    </div>
  )
}

export default function AuthLayout({ children, eyebrow, title, description, variant = 'login' }) {
  return (
    <div className="h-dvh w-screen overflow-hidden bg-[#0f172a] lg:flex">
      {/* Left brand panel (desktop only) */}
      <section className="hidden lg:flex lg:w-1/2 flex-col justify-between overflow-hidden bg-[#0f172a] p-8 text-white">
        <div className="relative z-10 flex flex-col justify-between h-full">
          <div>
            <BuildingMark dark />
            <div className="mt-16 lg:mt-20">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-[#22d3ee]">
                {eyebrow}
              </p>
              <h1 className="max-w-[30rem] text-4xl font-bold leading-[1.05] tracking-[-0.04em] sm:text-5xl text-white">
                {title}
              </h1>
              <p className="mt-6 max-w-sm text-sm leading-6 text-slate-400">{description}</p>
            </div>
          </div>
          <div className="mt-8 lg:mt-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
              <span className="w-2 h-2 rounded-full bg-[#14b8a6]" />
              Secure sign-in with Supabase
            </div>
          </div>
        </div>
        <div className="relative z-0">
          <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full border-[2px] border-white/5 blur-2xl" />
          <div className="absolute -left-20 -bottom-20 h-48 w-48 rounded-full bg-[#0f766e]/10 blur-3xl" />
        </div>
      </section>

      {/* Right form panel */}
      <section className="flex min-h-dvh items-center justify-center overflow-y-auto bg-[#0f172a] p-4 sm:p-6 lg:p-10 lg:w-1/2">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl shadow-black/20 border border-slate-100 p-8 sm:p-10">
          <FormBrand />
          {children}
        </div>
      </section>
    </div>
  )
}
