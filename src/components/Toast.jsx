import { X } from 'lucide-react'

const toastStyles = {
  default: 'bg-slate-900 text-white',
  success: 'bg-emerald-600 text-white',
  warning: 'bg-amber-500 text-slate-950',
  danger: 'bg-rose-600 text-white',
}

export function ToastContainer({ toasts, onDismiss }) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-3">
      {toasts.map((toast) => (
        <div key={toast.id} className={`group flex items-start justify-between gap-4 rounded-3xl p-4 shadow-xl ${toastStyles[toast.variant] ?? toastStyles.default}`}>
          <div>
            <p className="text-sm font-semibold">{toast.title}</p>
            {toast.description && <p className="mt-1 text-xs opacity-90">{toast.description}</p>}
          </div>
          <button onClick={() => onDismiss(toast.id)} className="opacity-70 transition hover:opacity-100" type="button">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
