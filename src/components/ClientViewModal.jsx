import { Modal } from './Modal'
import { Button } from './Button'
import { Badge } from './Badge'
import { formatCurrency, formatDate } from '../utils/format'
import { parseClientNotes } from '../utils/client'
import { User, Mail, Phone, Calendar, ClipboardList, Clock, DollarSign } from 'lucide-react'

export function ClientViewModal({ open, client, onClose }) {
  if (!client) return null

  const parsedNotes = parseClientNotes(client.notes)


  return (
    <Modal
      open={open}
      title="Client Profile Detail"
      description="Overview of registered session, contact information, and payment log."
      onClose={onClose}
    >
      <div className="space-y-6 max-h-[70vh] overflow-y-auto px-1">
        {/* Contact Info Card */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <User className="h-4 w-4" /> Contact Information
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 text-sm">
            <p className="flex justify-between sm:justify-start sm:gap-4">
              <span className="text-slate-500 font-semibold w-24">Name:</span>
              <span className="text-slate-900 font-bold">{client.client_name}</span>
            </p>
            <p className="flex justify-between sm:justify-start sm:gap-4">
              <span className="text-slate-500 font-semibold w-24">Email:</span>
              <span className="text-slate-900 font-medium truncate">{client.email || '—'}</span>
            </p>
            <p className="flex justify-between sm:justify-start sm:gap-4">
              <span className="text-slate-500 font-semibold w-24">Phone:</span>
              <span className="text-slate-900 font-medium">{client.phone || '—'}</span>
            </p>
          </div>
        </div>

        {/* Event / Session details */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Calendar className="h-4 w-4" /> Session & Stage Information
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 text-sm">
            <p className="flex justify-between sm:justify-start sm:gap-4">
              <span className="text-slate-500 font-semibold w-24">Type:</span>
              <span className="text-slate-900 font-semibold">{client.event_type || '—'}</span>
            </p>
            <p className="flex justify-between sm:justify-start sm:gap-4">
              <span className="text-slate-500 font-semibold w-24">Date:</span>
              <span className="text-slate-900">{formatDate(client.event_date)}</span>
            </p>
            <p className="flex justify-between sm:justify-start sm:gap-4">
              <span className="text-slate-500 font-semibold w-24">Delivery:</span>
              <span className="text-slate-900">{formatDate(client.expected_delivery_date)}</span>
            </p>
            <div className="flex justify-between sm:justify-start sm:gap-4 items-center">
              <span className="text-slate-500 font-semibold w-24">Lead Status:</span>
              <Badge variant="default" className="text-xs">{client.lead_status || 'New'}</Badge>
            </div>
            <div className="flex justify-between sm:justify-start sm:gap-4 items-center">
              <span className="text-slate-500 font-semibold w-24">Pipeline Stage:</span>
              <Badge variant="warning" className="text-xs">{client.pipeline_stage || 'Enquiry'}</Badge>
            </div>
          </div>
        </div>

        {/* Financial Summary */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <DollarSign className="h-4 w-4" /> Accounts Ledger
          </h3>
          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div className="bg-white p-3 rounded-xl border border-slate-100 text-center">
              <p className="text-xs text-slate-400 font-semibold uppercase">Total Fee</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{formatCurrency(client.total_amount)}</p>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-100 text-center">
              <p className="text-xs text-slate-400 font-semibold uppercase">Deposit Paid</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{formatCurrency(client.deposit_amount)}</p>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-100 text-center">
              <p className="text-xs text-slate-400 font-semibold uppercase">Balance Due</p>
              <p className={`mt-1 text-lg font-bold ${client.balance_amount > 0 ? 'text-rose-700' : 'text-green-700'}`}>
                {formatCurrency(client.balance_amount)}
              </p>
            </div>
          </div>
          <div className="flex justify-between text-sm items-center pt-2">
            <span className="text-slate-500 font-semibold">Payment Status:</span>
            <Badge variant={client.payment_status === 'Paid' ? 'success' : client.payment_status === 'Partial' ? 'warning' : 'default'}>
              {client.payment_status || 'Pending'}
            </Badge>
          </div>
        </div>

        {/* Special Notes */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <ClipboardList className="h-4 w-4" /> Studio Notes
          </h3>
          <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{parsedNotes.text || 'No notes logged.'}</p>
        </div>

        {/* Actions bar */}
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="primary" type="button" onClick={onClose} className="rounded-xl">
            Close
          </Button>
        </div>
      </div>
    </Modal>
  )
}
