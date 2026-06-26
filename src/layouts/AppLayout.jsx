import { NavLink, Outlet } from 'react-router-dom'
import { LogOut, UserCircle2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { ToastContainer } from '../components/Toast'

const navigation = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Clients', to: '/clients' },
  { label: 'Pipeline', to: '/pipeline' },
  { label: 'Payments', to: '/payments' },
  { label: 'Profile', to: '/profile' },
]

export function AppLayout() {
  const { user, logout } = useAuth()
  const { toasts, removeToast } = useToast()

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col lg:flex-row">
        <aside className="w-full border-b border-slate-200 bg-white px-4 py-6 lg:h-screen lg:w-72 lg:border-r lg:border-b-0 lg:px-5 lg:py-8">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white">R</div>
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-slate-500">ReelCRM</p>
              <h1 className="text-xl font-semibold text-slate-900">Studio Control</h1>
            </div>
          </div>

          <nav className="mt-8 space-y-2">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `block rounded-2xl px-4 py-3 text-sm font-medium transition ${
                    isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <div className="flex-1 bg-slate-50">
          <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
            <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-4 lg:px-6">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.24em] text-slate-500">Studio</p>
                <p className="text-lg font-semibold text-slate-900">Portrait & Event Photography</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden items-center gap-3 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
                  <UserCircle2 className="h-5 w-5 text-slate-500" />
                  <div className="text-sm leading-tight">
                    <p className="font-medium text-slate-900">{user?.email ?? 'Studio User'}</p>
                    <p className="text-slate-500">Account</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                  onClick={logout}
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto px-4 py-6 lg:px-6">
            <Outlet />
          </main>
        </div>
      </div>
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  )
}
