import { useEffect, useMemo, useState } from 'react'
import { 
  CheckCircle2, 
  RefreshCw, 
  HelpCircle, 
  Calendar, 
  Edit3, 
  CheckSquare, 
  Search, 
  Filter, 
  ArrowUpDown, 
  Trash2, 
  Plus, 
  Users, 
  Video, 
  Clock, 
  CreditCard, 
  TrendingUp,
  FileCheck2,
  X,
  Save,
  ShieldAlert,
  ChevronRight
} from 'lucide-react'
import { Card } from '../components/Card'
import { Button } from '../components/Button'
import { Badge } from '../components/Badge'
import { Loader } from '../components/Loader'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ClientLedgerDrawer } from '../components/ClientLedgerDrawer'
import { useToast } from '../hooks/useToast'
import { useRealtimeClients } from '../hooks/useRealtimeClients'
import { getAllClients, updateClient, deleteClient } from '../services/clientService'
import { leadStatuses, pipelineStages, eventTypes, paymentStatuses } from '../types'
import { formatDate, formatCurrency } from '../utils/format'
import { calculateBalance, getPaymentStatus, parseClientNotes, serializeClientNotes } from '../utils/client'

const stageDefinitions = [
  { name: 'Enquiry', color: 'blue', icon: HelpCircle, bgClass: 'bg-blue-50 border-blue-100 text-blue-800', badgeClass: 'bg-blue-600', borderLeft: 'border-l-blue-500' },
  { name: 'Confirmed', color: 'green', icon: CheckCircle2, bgClass: 'bg-green-50 border-green-100 text-green-800', badgeClass: 'bg-green-600', borderLeft: 'border-l-green-500' },
  { name: 'Shoot Scheduled', color: 'purple', icon: Video, bgClass: 'bg-purple-50 border-purple-100 text-purple-800', badgeClass: 'bg-purple-600', borderLeft: 'border-l-purple-500' },
  { name: 'Editing', color: 'orange', icon: Edit3, bgClass: 'bg-orange-50 border-orange-100 text-orange-800', badgeClass: 'bg-orange-600', borderLeft: 'border-l-orange-500' },
  { name: 'Delivered', color: 'emerald', icon: CheckSquare, bgClass: 'bg-emerald-50 border-emerald-100 text-emerald-800', badgeClass: 'bg-emerald-600', borderLeft: 'border-l-emerald-500' },
]

export function Pipeline() {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeUpdating, setActiveUpdating] = useState(null)
  const [draggedOverStage, setDraggedOverStage] = useState(null)
  const [draggedClientId, setDraggedClientId] = useState(null)
  const [error, setError] = useState(null)

  // Drawer & Modals state
  const [drawerClient, setDrawerClient] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [selectedLedgerClient, setSelectedLedgerClient] = useState(null)

  // Drawer Form fields state
  const [drawerName, setDrawerName] = useState('')
  const [drawerEmail, setDrawerEmail] = useState('')
  const [drawerPhone, setDrawerPhone] = useState('')
  const [drawerEventType, setDrawerEventType] = useState('')
  const [drawerEventDate, setDrawerEventDate] = useState('')
  const [drawerDeliveryDate, setDrawerDeliveryDate] = useState('')
  const [drawerLeadStatus, setDrawerLeadStatus] = useState('')
  const [drawerStage, setDrawerStage] = useState('')
  const [drawerNotes, setDrawerNotes] = useState('')
  const [drawerDeposit, setDrawerDeposit] = useState('0')
  const [drawerTotal, setDrawerTotal] = useState('0')
  const [savingDrawer, setSavingDrawer] = useState(false)

  // Active mobile column tab
  const [activeMobileTab, setActiveMobileTab] = useState('Enquiry')

  // Filters & Sorting state
  const [search, setSearch] = useState('')
  const [filterEventType, setFilterEventType] = useState('')
  const [filterLeadStatus, setFilterLeadStatus] = useState('')
  const [filterPaymentStatus, setFilterPaymentStatus] = useState('')
  const [filterEventDate, setFilterEventDate] = useState('')
  const [sortBy, setSortBy] = useState('newest')

  const { showToast } = useToast()
  const refreshKey = useRealtimeClients()

  const loadPipeline = async (showLoader = true) => {
    if (showLoader) setLoading(true)
    const { data, error: loadError } = await getAllClients()
    setClients(data ?? [])
    setLoading(false)
    if (loadError) {
      setError(loadError)
    }
  }

  useEffect(() => {
    loadPipeline()
  }, [refreshKey])

  // Reset Drawer fields when drawerClient updates
  useEffect(() => {
    if (drawerClient) {
      const parsedNotes = parseClientNotes(drawerClient.notes)
      setDrawerName(drawerClient.client_name || '')
      setDrawerEmail(drawerClient.email || '')
      setDrawerPhone(drawerClient.phone || '')
      setDrawerEventType(drawerClient.event_type || '')
      setDrawerEventDate(drawerClient.event_date || '')
      setDrawerDeliveryDate(drawerClient.expected_delivery_date || '')
      setDrawerLeadStatus(drawerClient.lead_status || 'New')
      setDrawerStage(drawerClient.pipeline_stage || 'Enquiry')
      setDrawerNotes(parsedNotes.text)
      setDrawerDeposit(String(drawerClient.deposit_amount ?? 0))
      setDrawerTotal(String(drawerClient.total_amount ?? 0))
    } else {
      setDrawerName('')
      setDrawerEmail('')
      setDrawerPhone('')
      setDrawerEventType('')
      setDrawerEventDate('')
      setDrawerDeliveryDate('')
      setDrawerLeadStatus('')
      setDrawerStage('')
      setDrawerNotes('')
      setDrawerDeposit('0')
      setDrawerTotal('0')
    }
  }, [drawerClient])

  // Sync drawer fields when clients list updates (e.g. from Ledger updates)
  useEffect(() => {
    if (selectedLedgerClient) {
      const updated = clients.find((c) => c.id === selectedLedgerClient.id)
      if (updated) {
        setDrawerClient(updated)
        setSelectedLedgerClient(updated)
      }
    }
  }, [clients])

  // Drag and Drop handlers
  const handleDragStart = (event, clientId) => {
    setDraggedClientId(clientId)
    event.dataTransfer.setData('text/plain', clientId)
    event.dataTransfer.effectAllowed = 'move'
  }

  const handleDragEnd = () => {
    setDraggedClientId(null)
    setDraggedOverStage(null)
  }

  const handleDragOver = (event, stage) => {
    event.preventDefault()
    if (draggedOverStage !== stage) {
      setDraggedOverStage(stage)
    }
  }

  const handleDragLeave = () => {
    setDraggedOverStage(null)
  }

  const handleDrop = async (event, targetStage) => {
    event.preventDefault()
    setDraggedOverStage(null)
    setDraggedClientId(null)
    
    const clientId = event.dataTransfer.getData('text/plain')
    const client = clients.find((item) => item.id === clientId)
    if (!client || client.pipeline_stage === targetStage) return

    // Optimistic UI updates
    const previousClients = [...clients]
    setClients((prev) => prev.map((c) => c.id === clientId ? { ...c, pipeline_stage: targetStage } : c))

    setActiveUpdating(clientId)
    const { error: updateError } = await updateClient(clientId, { pipeline_stage: targetStage })
    setActiveUpdating(null)

    if (updateError) {
      // Revert optimistic update
      setClients(previousClients)
      showToast({ title: 'Pipeline update failed', description: updateError.message, variant: 'danger' })
      return
    }

    showToast({ title: 'Pipeline updated', description: `${client.client_name} moved to ${targetStage}`, variant: 'success' })
  }

  // Save changes from Drawer Form
  const handleSaveDrawer = async (e) => {
    e.preventDefault()
    if (!drawerClient) return

    setSavingDrawer(true)
    const total = Number(drawerTotal) || 0
    const deposit = Number(drawerDeposit) || 0
    const balance = calculateBalance(total, deposit)
    const paymentStatus = getPaymentStatus(deposit, balance)

    const parsedNotes = parseClientNotes(drawerClient.notes)

    const payload = {
      client_name: drawerName,
      email: drawerEmail,
      phone: drawerPhone,
      event_type: drawerEventType,
      event_date: drawerEventDate || null,
      expected_delivery_date: drawerDeliveryDate || null,
      lead_status: drawerLeadStatus,
      pipeline_stage: drawerStage,
      notes: serializeClientNotes(drawerNotes, parsedNotes.metadata),
      deposit_amount: deposit,
      total_amount: total,
      balance_amount: balance,
      payment_status: paymentStatus
    }

    const { error: updateError } = await updateClient(drawerClient.id, payload)
    setSavingDrawer(false)

    if (updateError) {
      showToast({ title: 'Update failed', description: updateError.message, variant: 'danger' })
      return
    }

    showToast({ title: 'Client details saved', variant: 'success' })
    setDrawerClient(null)
    loadPipeline(false)
  }

  const handleDeleteClient = async () => {
    if (!deleteId) return
    const { error: deleteError } = await deleteClient(deleteId)
    setConfirmOpen(false)
    if (deleteError) {
      showToast({ title: 'Delete failed', description: deleteError.message, variant: 'danger' })
      return
    }
    showToast({ title: 'Client deleted', variant: 'success' })
    setDeleteId(null)
    setDrawerClient(null)
    loadPipeline(false)
  }

  // Filtered & Sorted clients logic
  const processedClients = useMemo(() => {
    let list = [...clients]

    // Search query
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter((c) => 
        (c.client_name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q)
      )
    }

    // Filters
    if (filterEventType) list = list.filter((c) => c.event_type === filterEventType)
    if (filterLeadStatus) list = list.filter((c) => c.lead_status === filterLeadStatus)
    if (filterPaymentStatus) list = list.filter((c) => c.payment_status === filterPaymentStatus)
    if (filterEventDate) list = list.filter((c) => c.event_date === filterEventDate)

    // Sort
    if (sortBy === 'newest') {
      list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    } else if (sortBy === 'oldest') {
      list.sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))
    } else if (sortBy === 'upcoming') {
      list.sort((a, b) => {
        if (!a.event_date) return 1
        if (!b.event_date) return -1
        return new Date(a.event_date) - new Date(b.event_date)
      })
    }

    return list
  }, [clients, search, filterEventType, filterLeadStatus, filterPaymentStatus, filterEventDate, sortBy])

  // Statistics Computations
  const stats = useMemo(() => {
    const active = clients.filter((c) => c.lead_status !== 'Cancelled').length
    const todayStr = new Date().toISOString().split('T')[0]
    const todayShoots = clients.filter((c) => c.event_date === todayStr).length
    const editingCount = clients.filter((c) => c.pipeline_stage === 'Editing').length
    
    const deliveredTodayCount = clients.filter((c) => {
      if (c.pipeline_stage !== 'Delivered') return false
      const updatedDate = c.updated_at ? new Date(c.updated_at).toISOString().split('T')[0] : ''
      return updatedDate === todayStr
    }).length

    const pendingPaymentsCount = clients.filter((c) => (c.balance_amount || 0) > 0 && c.payment_status !== 'Paid').length
    const totalRev = clients.reduce((sum, c) => sum + Number(c.total_amount || 0), 0)

    return {
      active,
      todayShoots,
      editingCount,
      deliveredTodayCount,
      pendingPaymentsCount,
      totalRev,
    }
  }, [clients])

  // Columns data mapping
  const stageColumns = useMemo(() => {
    return stageDefinitions.map((stageInfo) => {
      const items = processedClients.filter((c) => c.pipeline_stage === stageInfo.name)
      const totalRev = items.reduce((sum, c) => sum + Number(c.total_amount || 0), 0)
      return {
        ...stageInfo,
        items,
        totalRev,
      }
    })
  }, [processedClients])

  const handleResetFilters = () => {
    setSearch('')
    setFilterEventType('')
    setFilterLeadStatus('')
    setFilterPaymentStatus('')
    setFilterEventDate('')
    setSortBy('newest')
  }

  // Dynamic values inside Drawer form
  const drawerBalance = calculateBalance(drawerTotal, drawerDeposit)
  const drawerPaymentStatus = getPaymentStatus(drawerDeposit, drawerBalance)

  if (loading) {
    return <Loader label="Loading workflow CRM pipeline" />
  }

  if (error) {
    return (
      <Card className="border-rose-100 bg-rose-50/50">
        <p className="text-rose-700 font-medium font-semibold">Unable to load pipeline metrics. Details: {error.message || 'Supabase request error'}</p>
      </Card>
    )
  }

  return (
    <div className="space-y-6 relative overflow-hidden">
      {/* 1. Statistics Bar */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        <Card className="rounded-2xl border-slate-200/80 p-3 shadow-xs flex flex-col justify-between hover:shadow-sm transition bg-white">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Clients</span>
            <Users className="h-3.5 w-3.5 text-blue-500" />
          </div>
          <p className="text-xl font-extrabold text-slate-900 mt-1">{stats.active}</p>
        </Card>
        <Card className="rounded-2xl border-slate-200/80 p-3 shadow-xs flex flex-col justify-between hover:shadow-sm transition bg-white">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Today's Shoots</span>
            <Video className="h-3.5 w-3.5 text-purple-500" />
          </div>
          <p className="text-xl font-extrabold text-slate-900 mt-1">{stats.todayShoots}</p>
        </Card>
        <Card className="rounded-2xl border-slate-200/80 p-3 shadow-xs flex flex-col justify-between hover:shadow-sm transition bg-white">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Editing Queue</span>
            <Clock className="h-3.5 w-3.5 text-orange-500" />
          </div>
          <p className="text-xl font-extrabold text-slate-900 mt-1">{stats.editingCount}</p>
        </Card>
        <Card className="rounded-2xl border-slate-200/80 p-3 shadow-xs flex flex-col justify-between hover:shadow-sm transition bg-white">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Delivered Today</span>
            <FileCheck2 className="h-3.5 w-3.5 text-emerald-500" />
          </div>
          <p className="text-xl font-extrabold text-slate-900 mt-1">{stats.deliveredTodayCount}</p>
        </Card>
        <Card className="rounded-2xl border-slate-200/80 p-3 shadow-xs flex flex-col justify-between hover:shadow-sm transition bg-white">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pending Pay</span>
            <CreditCard className="h-3.5 w-3.5 text-rose-500" />
          </div>
          <p className="text-xl font-extrabold text-rose-700 mt-1">{stats.pendingPaymentsCount}</p>
        </Card>
        <Card className="rounded-2xl border-slate-200/80 p-3 shadow-xs flex flex-col justify-between hover:shadow-sm transition bg-white">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Volume</span>
            <TrendingUp className="h-3.5 w-3.5 text-slate-500" />
          </div>
          <p className="text-xl font-extrabold text-slate-900 mt-1 truncate">{formatCurrency(stats.totalRev)}</p>
        </Card>
      </div>

      {/* 2. Top Toolbar */}
      <Card className="rounded-2xl border-slate-200 p-4 shadow-sm bg-white">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-sm">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-4 w-4 text-slate-400" />
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by client name..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none transition focus:border-slate-400 focus:bg-white focus:ring-1 focus:ring-slate-200"
            />
          </div>

          {/* Filters Panel */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
              <Filter className="h-3 w-3 text-slate-500" />
              <select
                value={filterEventType}
                onChange={(e) => setFilterEventType(e.target.value)}
                className="bg-transparent border-none text-[11px] text-slate-700 outline-none font-semibold"
              >
                <option value="">All Events</option>
                {eventTypes.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
              <select
                value={filterLeadStatus}
                onChange={(e) => setFilterLeadStatus(e.target.value)}
                className="bg-transparent border-none text-[11px] text-slate-700 outline-none font-semibold"
              >
                <option value="">All Leads</option>
                {leadStatuses.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
              <select
                value={filterPaymentStatus}
                onChange={(e) => setFilterPaymentStatus(e.target.value)}
                className="bg-transparent border-none text-[11px] text-slate-700 outline-none font-semibold"
              >
                <option value="">All Payments</option>
                {paymentStatuses.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
              <ArrowUpDown className="h-3 w-3 text-slate-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent border-none text-[11px] text-slate-700 outline-none font-semibold"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="upcoming">Upcoming Event</option>
              </select>
            </div>

            {(search || filterEventType || filterLeadStatus || filterPaymentStatus || filterEventDate) && (
              <button
                onClick={handleResetFilters}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline px-1"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* 3. Mobile tabs view */}
      <div className="flex md:hidden bg-white border border-slate-200 rounded-xl p-1 gap-1">
        {stageDefinitions.map((stage) => (
          <button
            key={stage.name}
            type="button"
            onClick={() => setActiveMobileTab(stage.name)}
            className={`flex-1 text-[10px] font-bold py-1.5 px-1 rounded-lg text-center transition-all ${
              activeMobileTab === stage.name
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {stage.name}
          </button>
        ))}
      </div>

      {/* 4. Compact board container */}
      <div className="w-full">
        {/* Desktop grid layout - 5 columns, wraps on tablet/medium, shows active tab on mobile */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 w-full">
          {stageColumns.map((col) => {
            const isDraggedOver = draggedOverStage === col.name
            const ColIcon = col.icon

            // Filter columns on mobile to only display activeMobileTab
            const isVisibleOnMobile = activeMobileTab === col.name

            return (
              <div 
                key={col.name} 
                className={`flex flex-col rounded-2xl border transition-all duration-200 bg-slate-50/50 ${
                  isVisibleOnMobile ? 'flex' : 'hidden md:flex'
                } ${
                  isDraggedOver 
                    ? 'border-slate-400 bg-slate-100 ring-1 ring-slate-100' 
                    : 'border-slate-200'
                }`}
                onDragOver={(e) => handleDragOver(e, col.name)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, col.name)}
              >
                {/* Column header */}
                <div className={`p-3 rounded-t-2xl border-b flex flex-col gap-1 shrink-0 ${col.bgClass}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <ColIcon className="h-3.5 w-3.5" />
                      <span className="text-[11px] font-extrabold uppercase tracking-wider">{col.name}</span>
                    </div>
                    <span className={`inline-flex items-center justify-center rounded-full text-[10px] font-bold h-5 w-5 ${col.badgeClass} text-white`}>
                      {col.items.length}
                    </span>
                  </div>
                  <div className="text-[9px] font-bold uppercase tracking-wider opacity-80">
                    {formatCurrency(col.totalRev)}
                  </div>
                </div>

                {/* Cards scroll area */}
                <div className="flex-1 overflow-y-auto p-2 space-y-2 max-h-[500px] min-h-[350px]">
                  {col.items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 px-2 text-center rounded-xl bg-white border border-dashed border-slate-200">
                      <h4 className="text-[10px] font-bold text-slate-600">No clients</h4>
                    </div>
                  ) : (
                    col.items.map((client) => {
                      const isDraggingThis = draggedClientId === client.id
                      return (
                        <div
                          key={client.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, client.id)}
                          onDragEnd={handleDragEnd}
                          onClick={() => setDrawerClient(client)}
                          className={`group rounded-xl bg-white border-l-4 p-2.5 border border-slate-200/70 hover:border-slate-300 hover:shadow-xs transition-all duration-150 cursor-pointer ${col.borderLeft} ${
                            isDraggingThis ? 'opacity-30 border-dashed scale-95 shadow-inner' : ''
                          } ${activeUpdating === client.id ? 'opacity-50 pointer-events-none' : ''}`}
                          style={{ height: '95px' }}
                        >
                          <div className="flex flex-col justify-between h-full">
                            <div className="min-w-0">
                              <h4 className="font-extrabold text-slate-800 text-xs truncate leading-tight group-hover:text-blue-600 transition-colors">
                                {client.client_name}
                              </h4>
                              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400 truncate mt-0.5">
                                {client.event_type || 'Session'}
                              </p>
                            </div>
                            
                            <div className="flex items-center justify-between text-[9px] text-slate-400 border-t border-slate-50 pt-1">
                              <span className="font-semibold">{formatDate(client.event_date)}</span>
                              <div className="flex gap-1">
                                <Badge 
                                  variant={client.payment_status === 'Paid' ? 'success' : client.payment_status === 'Partial' ? 'warning' : 'default'}
                                  className="text-[8px] py-0 px-1 font-bold rounded-md"
                                >
                                  {client.payment_status || 'Pending'}
                                </Badge>
                                <Badge variant="default" className="text-[8px] py-0 px-1 font-bold rounded-md bg-slate-100 text-slate-700 border-0">
                                  {client.lead_status || 'New'}
                                </Badge>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 5. Right-side Drawer Overlay */}
      {drawerClient && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop dim overlay */}
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-300"
            onClick={() => setDrawerClient(null)}
          />

          {/* Drawer container panel */}
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 animate-slideLeft">
            {/* Drawer Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/50">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base leading-tight">Client details profile</h3>
                <p className="text-xs text-slate-400 font-medium">Update parameters directly. Save changes to commit updates.</p>
              </div>
              <button 
                type="button" 
                onClick={() => setDrawerClient(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Drawer Body Form */}
            <form onSubmit={handleSaveDrawer} className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="drawer_name" className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Client name</label>
                  <input
                    id="drawer_name"
                    value={drawerName}
                    onChange={(e) => setDrawerName(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-150"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="drawer_phone" className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Phone</label>
                    <input
                      id="drawer_phone"
                      value={drawerPhone}
                      onChange={(e) => setDrawerPhone(e.target.value)}
                      required
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label htmlFor="drawer_email" className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Email</label>
                    <input
                      id="drawer_email"
                      type="email"
                      value={drawerEmail}
                      onChange={(e) => setDrawerEmail(e.target.value)}
                      required
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="drawer_event_type" className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Event type</label>
                    <select
                      id="drawer_event_type"
                      value={drawerEventType}
                      onChange={(e) => setDrawerEventType(e.target.value)}
                      required
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400"
                    >
                      <option value="">Select type</option>
                      {eventTypes.map((type) => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="drawer_stage" className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Pipeline stage</label>
                    <select
                      id="drawer_stage"
                      value={drawerStage}
                      onChange={(e) => setDrawerStage(e.target.value)}
                      required
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400"
                    >
                      {pipelineStages.map((stage) => (
                        <option key={stage} value={stage}>{stage}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="drawer_event_date" className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Event date</label>
                    <input
                      id="drawer_event_date"
                      type="date"
                      value={drawerEventDate}
                      onChange={(e) => setDrawerEventDate(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition"
                    />
                  </div>
                  <div>
                    <label htmlFor="drawer_delivery_date" className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Expected delivery</label>
                    <input
                      id="drawer_delivery_date"
                      type="date"
                      value={drawerDeliveryDate}
                      onChange={(e) => setDrawerDeliveryDate(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="drawer_lead_status" className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Lead status</label>
                  <select
                    id="drawer_lead_status"
                    value={drawerLeadStatus}
                    onChange={(e) => setDrawerLeadStatus(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400"
                  >
                    {leadStatuses.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="drawer_total" className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Total session fee</label>
                    <input
                      id="drawer_total"
                      type="number"
                      step="0.01"
                      min="0"
                      value={drawerTotal}
                      onChange={(e) => setDrawerTotal(e.target.value)}
                      required
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Total Received</label>
                    <div className="mt-1.5 flex gap-2">
                      <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-700 font-bold">
                        {formatCurrency(drawerDeposit)}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedLedgerClient(drawerClient)}
                        className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3 text-xs font-bold transition-colors"
                      >
                        Ledger
                      </button>
                    </div>
                  </div>
                </div>

                {/* Ledger calculation view inside Drawer */}
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-[11px] border border-slate-100">
                  <div>
                    <p className="text-slate-400 font-bold uppercase">Calculated Due</p>
                    <p className={`mt-0.5 font-bold ${drawerBalance > 0 ? 'text-rose-700' : 'text-green-700'}`}>{formatCurrency(drawerBalance)}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 font-bold uppercase">Calculated status</p>
                    <p className="mt-0.5 font-bold text-slate-800">{drawerPaymentStatus}</p>
                  </div>
                  <div className="flex flex-col justify-center items-end">
                    <Badge variant={drawerPaymentStatus === 'Paid' ? 'success' : drawerPaymentStatus === 'Partial' ? 'warning' : 'default'} className="text-[9px] py-0.5 px-2 font-bold">
                      {drawerPaymentStatus}
                    </Badge>
                  </div>
                </div>

                <div>
                  <label htmlFor="drawer_notes" className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Session notes</label>
                  <textarea
                    id="drawer_notes"
                    rows="3"
                    value={drawerNotes}
                    onChange={(e) => setDrawerNotes(e.target.value)}
                    placeholder="Log deliverables, locations, brand preferences and remarks..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-150"
                  />
                </div>
              </div>

              {/* Action Buttons inside Drawer */}
              <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
                <Button 
                  type="submit" 
                  disabled={savingDrawer}
                  className="w-full flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white"
                >
                  <Save className="h-4 w-4" />
                  {savingDrawer ? 'Saving changes...' : 'Save changes'}
                </Button>
                <div className="flex gap-2">
                  <Button 
                    type="button" 
                    variant="secondary"
                    onClick={() => setDrawerClient(null)}
                    disabled={savingDrawer}
                    className="flex-1 rounded-xl py-2 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="button" 
                    onClick={() => {
                      setDeleteId(drawerClient.id)
                      setConfirmOpen(true)
                    }}
                    disabled={savingDrawer}
                    className="flex-1 rounded-xl py-2 text-xs border border-rose-200 text-rose-600 bg-rose-50/50 hover:bg-rose-100/50"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1 inline" /> Delete Client
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        open={confirmOpen}
        title="Delete client record"
        description="This action is destructive and cannot be undone. All client history and payments will be cleared."
        onConfirm={handleDeleteClient}
        onCancel={() => {
          setConfirmOpen(false)
          setDeleteId(null)
        }}
      />

      {/* Ledger statements drawer */}
      {selectedLedgerClient && (
        <ClientLedgerDrawer
          open={Boolean(selectedLedgerClient)}
          client={selectedLedgerClient}
          onClose={() => setSelectedLedgerClient(null)}
          onSaveSuccess={() => {
            loadPipeline(false)
          }}
        />
      )}
    </div>
  )
}
