import { Link } from 'react-router-dom'
import { Button } from '../components/Button'

export function NotFound() {
  return (
    <div className="flex min-h-[calc(100vh-120px)] items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">404</p>
        <h1 className="mt-4 text-4xl font-semibold text-slate-900">Page not found</h1>
        <p className="mt-4 text-sm text-slate-600">The route you tried doesn’t exist. Use the studio navigation to get back on track.</p>
        <Link to="/dashboard">
          <Button className="mt-8" variant="primary">Go to dashboard</Button>
        </Link>
      </div>
    </div>
  )
}
