import { useEffect, useMemo, useState } from 'react'
import { Landmark, CheckCircle, HelpCircle, AlertCircle, Eye, ShieldCheck } from 'lucide-react'
import { Card } from '../components/Card'
import { Loader } from '../components/Loader'
import { ClientLedgerDrawer } from '../components/ClientLedgerDrawer'
import { useRealtimeClients } from '../hooks/useRealtimeClients'
import { getAllClients } from '../services/clientService'
import { formatCurrency } from '../utils/format'
import { paymentStatuses } from '../types'

export function Payments() {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  // Ledger drawer state
  const [selectedClient, setSelectedClient] = useState(null)
  
  const refreshKey = useRealtimeClients()

  async function loadPayments() {
    const { data, error: loadError } = await getAllClients()
    setClients(data ?? [])
    setLoading(false)
    if (loadError) {
      setError(loadError)
    }
  }

  useEffect(() => {
    setLoading(true)
    loadPayments()
  }, [refreshKey])

  const summary = useMemo(() => {
    const revenueThisMonth = clients.reduce((total, client) => total + Number(client.total_amount || 0), 0)
    const outstandingBalance = clients.reduce((total, client) => total + Math.max(Number(client.balance_amount || 0), 0), 0)
    const statusCounts = paymentStatuses.reduce((result, status) => ({ ...result, [status]: 0 }), {})

    clients.forEach((client) => {
      const status = client.payment_status || 'Pending'
      if (statusCounts[status] !== undefined) {
        statusCounts[status] += 1
      }
    })

    return {
      revenueThisMonth,
      outstandingBalance,
      paidProjects: statusCounts.Paid || 0,
      partialPayments: statusCounts.Partial || 0,
      pendingPayments: statusCounts.Pending || 0,
    }
  }, [clients])

  if (loading) {
    return <Loader label="Loading payment accounts ledger" />
  }

  if (error) {
    return (
      <Card>
        <p className="text-slate-600">Unable to load payment details. Please try again.</p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Banner card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
              Payments Ledger
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Revenue & Deposits Ledger</h1>
            <p className="mt-1 text-sm text-slate-500">Track paid invoices, deposits and outstanding client balances in real-time.</p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm text-slate-600">
            <span className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 font-medium">
              <ShieldCheck className="h-4 w-4 text-emerald-500" /> Audited Ledger
            </span>
          </div>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="rounded-3xl border-slate-200 p-5 shadow-sm space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Revenue Volume</p>
          <p className="text-3xl font-extrabold text-slate-900">{formatCurrency(summary.revenueThisMonth)}</p>
          <p className="text-xs text-slate-400">Total bookings volume.</p>
        </Card>
        <Card className="rounded-3xl border-slate-200 p-5 shadow-sm space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Outstanding Balance</p>
          <p className="text-3xl font-extrabold text-rose-700">{formatCurrency(summary.outstandingBalance)}</p>
          <p className="text-xs text-slate-400">Unsettled accounts receivable.</p>
        </Card>
        <Card className="rounded-3xl border-slate-200 p-5 shadow-sm space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Fully Settled Projects</p>
          <p className="text-3xl font-extrabold text-green-700">{summary.paidProjects}</p>
          <p className="text-xs text-slate-400">Paid in full bookings count.</p>
        </Card>
        <Card className="rounded-3xl border-slate-200 p-5 shadow-sm space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Partial Settlements</p>
          <p className="text-3xl font-extrabold text-amber-700">{summary.partialPayments}</p>
          <p className="text-xs text-slate-400">Deposit payments made.</p>
        </Card>
      </div>

      {/* Payments Ledger Table */}
      <Card className="rounded-3xl border-slate-200 p-6 shadow-sm">
        <div className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Ledger Accounts</h2>
              <p className="text-sm text-slate-500">Select any record to view statement timeline or log payments.</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-left text-sm text-slate-700">
              <thead>
                <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th className="px-4 py-3">Client details</th>
                  <th className="px-4 py-3">Deposit paid</th>
                  <th className="px-4 py-3">Outstanding balance</th>
                  <th className="px-4 py-3">Total session fee</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => (
                  <tr key={client.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-900">{client.client_name || 'No Name'}</div>
                      <div className="text-xs text-slate-400">{client.event_type || 'Session'}</div>
                    </td>
                    <td className="px-4 py-4 font-medium text-slate-900">{formatCurrency(client.deposit_amount)}</td>
                    <td className="px-4 py-4 font-semibold text-slate-900">
                      {client.balance_amount > 0 ? (
                        <span className="text-rose-700">{formatCurrency(client.balance_amount)}</span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="px-4 py-4 font-medium text-slate-900">{formatCurrency(client.total_amount)}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
                        client.payment_status === 'Paid' 
                          ? 'bg-green-50 text-green-700' 
                          : client.payment_status === 'Partial' 
                          ? 'bg-amber-50 text-amber-700' 
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {client.payment_status === 'Paid' && <CheckCircle className="h-3.5 w-3.5 text-green-600" />}
                        {client.payment_status === 'Partial' && <AlertCircle className="h-3.5 w-3.5 text-amber-600" />}
                        {client.payment_status === 'Pending' && <HelpCircle className="h-3.5 w-3.5 text-slate-500" />}
                        {client.payment_status || 'Pending'}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button
                        onClick={() => setSelectedClient(client)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-bold text-white transition-colors"
                      >
                        <Eye className="h-3 w-3" /> View ledger
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      {/* Ledger statements drawer */}
      {selectedClient && (
        <ClientLedgerDrawer
          open={Boolean(selectedClient)}
          client={selectedClient}
          onClose={() => setSelectedClient(null)}
          onSaveSuccess={loadPayments}
        />
      )}
    </div>
  )
}
