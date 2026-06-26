export function Table({ children, className = '' }) {
  return <div className={`overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm ${className}`}>{children}</div>
}

export function TableHeader({ children }) {
  return (
    <div className="grid grid-cols-[1.8fr_1fr_1fr_1fr_0.8fr] gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
      {children}
    </div>
  )
}

export function TableRow({ children }) {
  return <div className="grid grid-cols-[1.8fr_1fr_1fr_1fr_0.8fr] gap-4 border-b border-slate-100 px-6 py-4 text-sm text-slate-700 last:border-b-0">{children}</div>
}
