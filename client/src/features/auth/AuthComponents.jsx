export function BuildingMark({ dark = false }) {
  return (
    <div className="flex items-center gap-3">
      <img
        src="/logo.png"
        alt="College Room Management System logo"
        className="h-14 w-14 object-contain drop-shadow-lg shadow-black/20"
      />
      <div>
        <p className={`text-base font-bold leading-tight tracking-tight ${dark ? 'text-white' : 'text-[#0f172a]'}`}>
          College Room
        </p>
        <p className={`text-base font-bold leading-tight tracking-tight ${dark ? 'text-white' : 'text-[#0f172a]'}`}>
          Management System
        </p>
        <p className={`mt-1 text-[9px] font-bold uppercase tracking-[0.2em] ${dark ? 'text-[#22d3ee]' : 'text-[#0f766e]'}`}>
          Campus living
        </p>
      </div>
    </div>
  )
}
