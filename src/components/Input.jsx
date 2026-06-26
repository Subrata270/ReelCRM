export function Input({ label, name, error, className = '', ...props }) {
  return (
    <label className={`block text-sm font-medium text-slate-700 ${className}`}>
      {label}
      <input
        name={name}
        id={name}
        className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
        {...props}
      />
      {error && <p className="mt-2 text-xs text-rose-600">{error.message}</p>}
    </label>
  )
}
