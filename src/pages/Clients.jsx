import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpDown, Plus, Search, Calendar, Landmark, CheckCircle, Clock } from 'lucide-react'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Table, TableHeader, TableRow } from '../components/Table'
import { Loader } from '../components/Loader'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { AddClientModal } from '../components/AddClientModal'
import { useToast } from '../hooks/useToast'
import { useClientList } from '../hooks/useClientList'
import { deleteClient } from '../services/clientService'
import { formatDate, formatCurrency } from '../utils/format'
import { eventTypes, leadStatuses, pipelineStages, paymentStatuses } from '../types'

const pageSize = 10

export function Clients() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [sortBy, setSortBy] = useState('event_date')
  const [sortOrder, setSortOrder] = useState('desc')
  const [filters, setFilters] = useState({
    lead_status: [],
    pipeline_stage: [],
    payment_status: [],
    event_date_from: '',
    event_date_to: '',
    upcomingShoots: false,
    pendingDeliveries: false,
  })
  const [deleteId, setDeleteId] = useState(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [addModalOpen, setAddModalOpen] = useState(false)
  
  const { showToast } = useToast()

  const { clients, count, loading, error } = useClientList({ 
    search, 
    filters, 
    page, 
    pageSize,
    sortBy,
    sortOrder 
  })

  const totalPages = Math.max(1, Math.ceil(count / pageSize))

  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (filters.lead_status.length > 0) count++
    if (filters.pipeline_stage.length > 0) count++
    if (filters.payment_status.length > 0) count++
    if (filters.event_date_from) count++
    if (filters.event_date_to) count++
    if (filters.upcomingShoots) count++
    if (filters.pendingDeliveries) count++
    return count
  }, [filters])

  const handleDelete = async () => {
    if (!deleteId) return
    const { error: deleteError } = await deleteClient(deleteId)
    if (deleteError) {
      showToast({ title: 'Delete failed', description: deleteError.message, variant: 'danger' })
      return
    }
    setConfirmOpen(false)
    setDeleteId(null)
    showToast({ title: 'Client deleted', variant: 'success' })
    setPage(1)
  }

  const handleFilterChange = (field, value) => {
    setPage(1)
    setFilters((current) => ({ ...current, [field]: value }))
  }

  const handleResetFilters = () => {
    setPage(1)
    setFilters({
      lead_status: [],
      pipeline_stage: [],
      payment_status: [],
      event_date_from: '',
      event_date_to: '',
      upcomingShoots: false,
      pendingDeliveries: false,
    })
  }

  const handleSort = (field) => {
    setPage(1)
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortOrder('desc')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
            Clients Management
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Studio Contacts Ledger</h2>
          <p className="mt-1 text-sm text-slate-500">Search, filter, and track leads moving through the pipeline.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button variant="primary" className="inline-flex items-center gap-2 rounded-2xl" onClick={() => setAddModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add client
          </Button>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-4 w-4 text-slate-400" />
            </span>
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              placeholder="Search by name, email, notes..."
              className="w-full min-w-[240px] rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-100 sm:w-auto"
            />
          </div>
        </div>
      </div>

      {/* Advanced Filters */}
      <Card className="rounded-3xl border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-700">Filters & Controls</h3>
          {activeFiltersCount > 0 && (
            <button
              onClick={handleResetFilters}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline"
            >
              Reset Filters ({activeFiltersCount})
            </button>
          )}
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Lead Status</label>
            <select
              value={filters.lead_status.join(',')}
              onChange={(event) => handleFilterChange('lead_status', event.target.value ? event.target.value.split(',') : [])}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition hover:border-slate-300 focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-100"
            >
              <option value="">All Statuses</option>
              {leadStatuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Pipeline Stage</label>
            <select
              value={filters.pipeline_stage.join(',')}
              onChange={(event) => handleFilterChange('pipeline_stage', event.target.value ? event.target.value.split(',') : [])}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition hover:border-slate-300 focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-100"
            >
              <option value="">All Stages</option>
              {pipelineStages.map((stage) => (
                <option key={stage} value={stage}>{stage}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Payment Status</label>
            <select
              value={filters.payment_status.join(',')}
              onChange={(event) => handleFilterChange('payment_status', event.target.value ? event.target.value.split(',') : [])}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition hover:border-slate-300 focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-100"
            >
              <option value="">All Payments</option>
              {paymentStatuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Date Constraints</label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input
                type="date"
                value={filters.event_date_from}
                onChange={(event) => handleFilterChange('event_date_from', event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs text-slate-900 outline-none focus:border-slate-500 focus:bg-white"
              />
              <input
                type="date"
                value={filters.event_date_to}
                onChange={(event) => handleFilterChange('event_date_to', event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs text-slate-900 outline-none focus:border-slate-500 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Quick Checkboxes */}
        <div className="mt-4 flex flex-wrap gap-4 rounded-2xl bg-slate-50 p-4 border border-slate-100">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center">Quick Filters:</span>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.upcomingShoots}
              onChange={(event) => handleFilterChange('upcomingShoots', event.target.checked)}
              className="h-4.5 w-4.5 rounded-lg border-slate-300 text-slate-900 focus:ring-slate-400"
            />
            Upcoming Shoots
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.pendingDeliveries}
              onChange={(event) => handleFilterChange('pendingDeliveries', event.target.checked)}
              className="h-4.5 w-4.5 rounded-lg border-slate-300 text-slate-900 focus:ring-slate-400"
            />
            Pending Deliveries
          </label>
        </div>
      </Card>

      {/* Clients Table / List */}
      {loading ? (
        <Loader label="Querying studio contacts ledger" />
      ) : error ? (
        <Card className="border-rose-100 bg-rose-50/50">
          <p className="text-rose-700 font-medium">Unable to load clients. Details: {error.message || 'Supabase request error'}</p>
        </Card>
      ) : clients.length === 0 ? (
        <Card className="text-center py-12 border-dashed">
          <Landmark className="mx-auto h-12 w-12 text-slate-400 stroke-1" />
          <h2 className="mt-4 text-xl font-semibold text-slate-900">No client records found</h2>
          <p className="mt-2 text-sm text-slate-500">Try modifying your search query, adjusting your status filters or click "Add client" to register a new record.</p>
          {activeFiltersCount > 0 && (
            <Button variant="secondary" className="mt-4 rounded-xl" onClick={handleResetFilters}>
              Reset Filters
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-4">
          <Table>
            <TableHeader>
              <span className="cursor-pointer select-none hover:text-slate-900 inline-flex items-center gap-1" onClick={() => handleSort('client_name')}>
                Client {sortBy === 'client_name' && <ArrowUpDown className="h-3 w-3" />}
              </span>
              <span className="cursor-pointer select-none hover:text-slate-900 inline-flex items-center gap-1" onClick={() => handleSort('event_date')}>
                Event Details {sortBy === 'event_date' && <ArrowUpDown className="h-3 w-3" />}
              </span>
              <span className="cursor-pointer select-none hover:text-slate-900 inline-flex items-center gap-1" onClick={() => handleSort('pipeline_stage')}>
                Pipeline & Status {sortBy === 'pipeline_stage' && <ArrowUpDown className="h-3 w-3" />}
              </span>
              <span className="cursor-pointer select-none hover:text-slate-900 inline-flex items-center gap-1" onClick={() => handleSort('balance_amount')}>
                Outstanding Balance {sortBy === 'balance_amount' && <ArrowUpDown className="h-3 w-3" />}
              </span>
              <span className="text-right">Actions</span>
            </TableHeader>
            {clients.map((client) => (
              <TableRow key={client.id}>
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900">{client.client_name || '—'}</p>
                  <p className="text-xs text-slate-500">{client.email || client.phone || 'No contact info'}</p>
                </div>
                <div className="space-y-1">
                  <p className="font-medium text-slate-900 flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-slate-400" />
                    {client.event_type || '—'}
                  </p>
                  <p className="text-xs text-slate-500">{formatDate(client.event_date)}</p>
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {client.pipeline_stage || '—'}
                  </p>
                  <p className="text-xs text-slate-500">{client.lead_status || '—'}</p>
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900">{formatCurrency(client.balance_amount)}</p>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <CheckCircle className={`h-3 w-3 ${client.payment_status === 'Paid' ? 'text-green-500' : 'text-amber-500'}`} />
                    {client.payment_status || '—'}
                  </p>
                </div>
                <div className="flex flex-wrap justify-end gap-2 text-right">
                  <Link to={`/clients/${client.id}`} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200">
                    View
                  </Link>
                  <Link to={`/clients/${client.id}/edit`} className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800">
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteId(client.id)
                      setConfirmOpen(true)
                    }}
                    className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                  >
                    Delete
                  </button>
                </div>
              </TableRow>
            ))}
          </Table>

          {/* Pagination Footer */}
          <div className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5 text-sm text-slate-700 sm:flex-row sm:items-center sm:justify-between shadow-sm">
            <p className="font-medium">
              Showing page <span className="font-semibold text-slate-900">{page}</span> of{' '}
              <span className="font-semibold text-slate-900">{totalPages}</span> ·{' '}
              <span className="font-semibold text-slate-900">{count}</span> total records
            </p>
            <div className="flex items-center gap-3">
              <Button variant="secondary" className="rounded-xl px-4 py-2" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}>
                Previous
              </Button>
              <Button variant="secondary" className="rounded-xl px-4 py-2" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={page >= totalPages}>
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* inline modals */}
      <AddClientModal open={addModalOpen} onClose={() => setAddModalOpen(false)} />

      <ConfirmDialog
        open={confirmOpen}
        title="Delete client record"
        description="This action is destructive and cannot be undone. All client history, pipeline stage information and payments will be cleared."
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
