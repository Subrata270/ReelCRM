export function Badge({ children, variant = 'default' }) {
  const base = 'inline-flex rounded-full px-3 py-1 text-xs font-semibold'
  const styles = {
    default: 'bg-slate-100 text-slate-700',
    primary: 'bg-slate-100 text-slate-700',
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-rose-100 text-rose-700',
  }
  return <span className={`${base} ${styles[variant] ?? styles.default}`}>{children}</span>
}
