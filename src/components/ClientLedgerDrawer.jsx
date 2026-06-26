import { useEffect, useState } from 'react'
import { X, Plus, Landmark, Receipt, Calendar, CreditCard, ChevronRight, CheckCircle2, AlertCircle, HelpCircle, RefreshCw } from 'lucide-react'
import { Button } from './Button'
import { Badge } from './Badge'
import { useToast } from '../hooks/useToast'
import { supabase } from '../services/supabaseClient'
import { parseClientNotes, serializeClientNotes, calculateBalance, getPaymentStatus } from '../utils/client'
import { formatCurrency, formatDate } from '../utils/format'

export function ClientLedgerDrawer({ open, client, onClose, onSaveSuccess }) {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)

  // Add payment form state
  const [amount, setAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [refNumber, setRefNumber] = useState('')
  const [paymentNotes, setPaymentNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { showToast } = useToast()

  const loadLedger = async () => {
    if (!client) return
    setLoading(true)
    try {
      // 1. Fetch payments linked to this client
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('client_id', client.id)
        .order('created_at', { ascending: true })

      if (error) throw error

      // 2. Parse client notes metadata
      const { metadata } = parseClientNotes(client.notes)

      // 3. Map metadata details
      const mapped = (data ?? []).map((pay) => {
        const meta = metadata[pay.id] || {}
        return {
          ...pay,
          payment_method: meta.payment_method || 'Cash',
          reference_number: meta.reference_number || '',
          notes: meta.notes || ''
        }
      })

      setPayments(mapped)
    } catch (err) {
      showToast({ title: 'Failed to load ledger', description: err.message, variant: 'danger' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open && client) {
      loadLedger()
      // Default payment date to today
      setPaymentDate(new Date().toISOString().split('T')[0])
      setShowAddForm(false)
      setAmount('')
      setRefNumber('')
      setPaymentNotes('')
    }
  }, [open, client])

  const handleAddPayment = async (e) => {
    e.preventDefault()
    if (!client) return

    const payAmount = Number(amount)
    if (!payAmount || payAmount <= 0) {
      showToast({ title: 'Invalid amount', description: 'Please enter a payment amount greater than zero.', variant: 'danger' })
      return
    }

    setSubmitting(true)
    try {
      // 1. Insert new payment row (Pending status to bypass database constraint)
      const { data: newPay, error: insertError } = await supabase
        .from('payments')
        .insert([{
          client_id: client.id,
          deposit_amount: payAmount,
          total_amount: 0,
          balance_amount: 0,
          payment_status: 'Pending',
          created_at: new Date(paymentDate).toISOString()
        }])
        .select()
        .single()

      if (insertError) throw insertError

      // 2. Update metadata in client notes
      const { metadata, text: clientNotesText } = parseClientNotes(client.notes)
      const updatedMetadata = {
        ...metadata,
        [newPay.id]: {
          payment_method: paymentMethod,
          reference_number: refNumber,
          notes: paymentNotes
        }
      }
      const newNotesString = serializeClientNotes(clientNotesText, updatedMetadata)

      // 3. Compute client-level metrics
      // Add new payment to current ledger items to avoid secondary fetch latency
      const allLedgerItems = [...payments, { ...newPay, deposit_amount: payAmount }]
      const totalReceived = allLedgerItems.reduce((sum, item) => sum + Number(item.deposit_amount || 0), 0)
      const outstanding = Math.max(0, Number(client.total_amount || 0) - totalReceived)
      
      let newStatus = 'Pending'
      if (outstanding <= 0) {
        newStatus = 'Paid'
      } else if (totalReceived > 0) {
        newStatus = 'Partial'
      }

      // 4. Save recalculated financial metrics to client table
      const { error: clientUpdateError } = await supabase
        .from('clients')
        .update({
          deposit_amount: totalReceived,
          balance_amount: outstanding,
          payment_status: newStatus,
          notes: newNotesString
        })
        .eq('id', client.id)

      if (clientUpdateError) throw clientUpdateError

      showToast({ title: 'Payment logged', description: `Successfully added transaction of ${formatCurrency(payAmount)}.`, variant: 'success' })
      
      // Update local client object metrics to reflect live changes in view
      client.deposit_amount = totalReceived
      client.balance_amount = outstanding
      client.payment_status = newStatus
      client.notes = newNotesString

      // Reset form states
      setAmount('')
      setRefNumber('')
      setPaymentNotes('')
      setShowAddForm(false)
      
      // Reload timeline history
      await loadLedger()

      if (onSaveSuccess) onSaveSuccess()
    } catch (err) {
      showToast({ title: 'Failed to record payment', description: err.message, variant: 'danger' })
    } finally {
      setSubmitting(false)
    }
  }

  if (!open || !client) return null

  // Live client values
  const projectValue = client.total_amount || 0
  const totalReceived = client.deposit_amount || 0
  const outstandingBalance = client.balance_amount || 0
  const status = client.payment_status || 'Pending'

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative w-full max-w-xl bg-white h-full shadow-2xl flex flex-col z-10 animate-slideLeft">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/50">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-1.5">
              <Landmark className="h-4.5 w-4.5 text-slate-700" /> Accounting Ledger Profile
            </h3>
            <p className="text-xs text-slate-400 font-semibold mt-0.5">{client.client_name} — {client.event_type || 'Session'}</p>
          </div>
          <button 
            type="button" 
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* 1. Account Summary Card */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3.5">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Ledger Statement</h4>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-white p-2.5 rounded-xl border border-slate-150 text-center">
                <span className="text-[9px] text-slate-400 font-bold uppercase block">Project Value</span>
                <span className="text-sm font-extrabold text-slate-800 mt-1 block">{formatCurrency(projectValue)}</span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-150 text-center">
                <span className="text-[9px] text-slate-400 font-bold uppercase block">Total Received</span>
                <span className="text-sm font-extrabold text-slate-800 mt-1 block text-green-700">{formatCurrency(totalReceived)}</span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-150 text-center">
                <span className="text-[9px] text-slate-400 font-bold uppercase block">Balance Due</span>
                <span className={`text-sm font-extrabold mt-1 block ${outstandingBalance > 0 ? 'text-rose-700' : 'text-slate-500'}`}>
                  {formatCurrency(outstandingBalance)}
                </span>
              </div>
            </div>
            <div className="flex justify-between items-center border-t border-slate-200/50 pt-2.5">
              <span className="text-xs font-bold text-slate-500">Payment Standing:</span>
              <Badge variant={status === 'Paid' ? 'success' : status === 'Partial' ? 'warning' : 'default'} className="text-[10px] font-bold px-2 py-0.5">
                {status}
              </Badge>
            </div>
          </div>

          {/* 2. Timeline List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Transaction History</h4>
              {!showAddForm && (
                <Button 
                  type="button" 
                  onClick={() => setShowAddForm(true)}
                  className="rounded-lg text-[10px] font-bold py-1 px-2.5 bg-slate-900 text-white hover:bg-slate-800 flex items-center gap-1"
                >
                  <Plus className="h-3 w-3" /> Add Payment
                </Button>
              )}
            </div>

            {/* Add Payment Form Panel */}
            {showAddForm && (
              <form onSubmit={handleAddPayment} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3.5 animate-fadeIn">
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-xs font-bold text-slate-700">Record New Transaction</span>
                  <button 
                    type="button" 
                    onClick={() => setShowAddForm(false)}
                    className="text-xs text-slate-400 hover:text-slate-600 font-semibold"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ledger_pay_amount" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Payment amount</label>
                    <input
                      id="ledger_pay_amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="e.g. 5000"
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label htmlFor="ledger_pay_date" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Payment date</label>
                    <input
                      id="ledger_pay_date"
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-slate-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ledger_pay_method" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Method</label>
                    <select
                      id="ledger_pay_method"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-slate-400"
                    >
                      <option value="UPI">UPI</option>
                      <option value="Cash">Cash</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Card">Card</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ledger_pay_ref" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Reference No. (Optional)</label>
                    <input
                      id="ledger_pay_ref"
                      value={refNumber}
                      onChange={(e) => setRefNumber(e.target.value)}
                      placeholder="TXN12345678"
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="ledger_pay_notes" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Transaction notes</label>
                  <input
                    id="ledger_pay_notes"
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    placeholder="Installment payment, advance, extra deliverables log..."
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-slate-400"
                  />
                </div>

                <Button 
                  type="submit" 
                  disabled={submitting}
                  className="w-full text-xs font-bold py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {submitting ? 'Recording...' : 'Record Payment'}
                </Button>
              </form>
            )}

            {/* Accounting timeline table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
              <table className="min-w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase text-[9px] font-bold tracking-wider">
                    <th className="px-3.5 py-2">Date / Method</th>
                    <th className="px-3.5 py-2">Reference / Notes</th>
                    <th className="px-3.5 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan="3" className="px-3.5 py-8 text-center text-slate-400">
                        <RefreshCw className="h-4 w-4 animate-spin inline mr-1 text-slate-300" />
                        Fetching ledger records...
                      </td>
                    </tr>
                  ) : payments.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="px-3.5 py-10 text-center text-slate-400">
                        No transactions recorded for this client.
                      </td>
                    </tr>
                  ) : (
                    payments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-slate-50/50">
                        <td className="px-3.5 py-2.5">
                          <p className="font-semibold text-slate-700">{formatDate(pay.created_at)}</p>
                          <span className="inline-flex items-center gap-1 text-[9px] text-slate-500 font-bold uppercase mt-0.5">
                            <CreditCard className="h-2.5 w-2.5 text-slate-400" /> {pay.payment_method}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <p className="text-slate-800 max-w-[200px] truncate">{pay.notes || '—'}</p>
                          {pay.reference_number && (
                            <span className="text-[9px] text-slate-400 font-semibold block mt-0.5">Ref: {pay.reference_number}</span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-extrabold text-emerald-700">
                          + {formatCurrency(pay.deposit_amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2 shrink-0">
          <Button 
            type="button" 
            variant="secondary"
            onClick={onClose}
            className="rounded-xl py-2 px-4 text-xs font-bold"
          >
            Close Statement
          </Button>
        </div>
      </div>
    </div>
  )
}
