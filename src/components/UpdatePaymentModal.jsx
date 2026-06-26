import { useEffect, useState } from 'react'
import { Modal } from './Modal'
import { Button } from './Button'
import { Input } from './Input'
import { useToast } from '../hooks/useToast'
import { updateClient } from '../services/clientService'
import { calculateBalance, getPaymentStatus } from '../utils/client'
import { formatCurrency } from '../utils/currency'

export function UpdatePaymentModal({ open, client, onClose, onSaveSuccess }) {
  const { showToast } = useToast()
  const [depositValue, setDepositValue] = useState('0')
  const [totalValue, setTotalValue] = useState('0')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (client) {
      setDepositValue(String(client.deposit_amount ?? 0))
      setTotalValue(String(client.total_amount ?? 0))
    }
  }, [client])

  const handleSavePayment = async (e) => {
    e.preventDefault()
    if (!client) return

    setSaving(true)
    const total = Number(totalValue) || 0
    const deposit = Number(depositValue) || 0
    const balance = calculateBalance(total, deposit)
    const status = getPaymentStatus(deposit, balance)

    const payload = {
      deposit_amount: deposit,
      total_amount: total,
      balance_amount: balance,
      payment_status: status
    }

    const { error } = await updateClient(client.id, payload)
    setSaving(false)

    if (error) {
      showToast({ title: 'Payment update failed', description: error.message, variant: 'danger' })
      return
    }

    showToast({ title: 'Payment ledger updated', description: `Updated payment details for ${client.client_name}`, variant: 'success' })
    if (onSaveSuccess) onSaveSuccess()
    onClose()
  }

  const modalBalance = calculateBalance(totalValue, depositValue)
  const modalStatus = getPaymentStatus(depositValue, modalBalance)

  return (
    <Modal
      open={open}
      title="Edit Client Ledger Account"
      description={`Update payment details for ${client?.client_name}`}
      onClose={onClose}
    >
      <form onSubmit={handleSavePayment} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Total Session Fee"
            type="number"
            step="0.01"
            min="0"
            value={totalValue}
            onChange={(e) => setTotalValue(e.target.value)}
            required
          />
          <Input
            label="Deposit Amount Paid"
            type="number"
            step="0.01"
            min="0"
            value={depositValue}
            onChange={(e) => setDepositValue(e.target.value)}
            required
          />
        </div>

        {/* Live calculation stats */}
        <div className="grid gap-3 grid-cols-3 rounded-2xl bg-slate-50 p-4 border text-xs">
          <div>
            <p className="text-slate-500 font-bold uppercase">Calculated Balance</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{formatCurrency(modalBalance)}</p>
          </div>
          <div>
            <p className="text-slate-500 font-bold uppercase">Calculated Status</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{modalStatus}</p>
          </div>
          <div className="flex flex-col justify-center">
            <span className={`inline-flex items-center justify-center font-bold px-2 py-0.5 rounded-full ${
              modalStatus === 'Paid' 
                ? 'bg-green-100 text-green-700' 
                : modalStatus === 'Partial' 
                ? 'bg-amber-100 text-amber-700' 
                : 'bg-slate-200 text-slate-700'
            }`}>
              {modalStatus}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-3">
          <Button variant="secondary" type="button" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Updating...' : 'Save Payment Details'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
