export function Loader({ label = 'Loading' }) {
  return (
    <div className="flex min-h-[240px] items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-slate-600">
      <div className="flex items-center gap-3 text-sm font-medium">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900"></span>
        {label}
      </div>
    </div>
  )
}
