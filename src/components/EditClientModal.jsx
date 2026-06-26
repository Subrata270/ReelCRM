import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Modal } from './Modal'
import { Button } from './Button'
import { Input } from './Input'
import { useToast } from '../hooks/useToast'
import { updateClient } from '../services/clientService'
import { calculateBalance, getPaymentStatus, parseClientNotes, serializeClientNotes } from '../utils/client'
import { formatCurrency } from '../utils/currency'
import { eventTypes, leadStatuses, pipelineStages, paymentStatuses } from '../types'

export function EditClientModal({ open, client, onClose, onSaveSuccess }) {
  const { showToast } = useToast()
  
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      client_name: '',
      phone: '',
      email: '',
      event_type: '',
      event_date: '',
      notes: '',
      lead_status: 'New',
      pipeline_stage: 'Enquiry',
      expected_delivery_date: '',
      deposit_amount: '0',
      total_amount: '0',
    },
  })

  const depositAmount = watch('deposit_amount')
  const totalAmount = watch('total_amount')
  const balanceAmount = calculateBalance(totalAmount, depositAmount)
  const paymentStatus = getPaymentStatus(depositAmount, balanceAmount)

  // Reset form when client changes
  useEffect(() => {
    if (client) {
      const parsedNotes = parseClientNotes(client.notes)
      reset({
        client_name: client.client_name || '',
        phone: client.phone || '',
        email: client.email || '',
        event_type: client.event_type || '',
        event_date: client.event_date || '',
        notes: parsedNotes.text,
        lead_status: client.lead_status || 'New',
        pipeline_stage: client.pipeline_stage || 'Enquiry',
        expected_delivery_date: client.expected_delivery_date || '',
        deposit_amount: String(client.deposit_amount ?? 0),
        total_amount: String(client.total_amount ?? 0),
      })
    }
  }, [client, reset])

  const onSubmit = async (values) => {
    try {
      const parsedNotes = parseClientNotes(client.notes)
      const payload = {
        ...values,
        deposit_amount: Number(values.deposit_amount) || 0,
        total_amount: Number(values.total_amount) || 0,
        balance_amount: balanceAmount,
        payment_status: paymentStatus,
        notes: serializeClientNotes(values.notes, parsedNotes.metadata)
      }

      const { error } = await updateClient(client.id, payload)
      if (error) {
        showToast({ title: 'Unable to update client', description: error.message, variant: 'danger' })
        return
      }

      showToast({ title: 'Client updated successfully', variant: 'success' })
      if (onSaveSuccess) onSaveSuccess()
      onClose()
    } catch (err) {
      showToast({ title: 'An error occurred', description: err.message, variant: 'danger' })
    }
  }

  return (
    <Modal
      open={open}
      title="Edit Client Details"
      description="Modify client profile, stage, or payments. All updates persist immediately."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto px-1">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Client name"
            placeholder="Jane Doe"
            {...register('client_name', { required: 'Name is required' })}
            error={errors.client_name}
          />
          <Input
            label="Phone"
            placeholder="(555) 123-4567"
            {...register('phone', { required: 'Phone is required' })}
            error={errors.phone}
          />
          <Input
            label="Email"
            type="email"
            placeholder="client@example.com"
            {...register('email', { required: 'Email is required' })}
            error={errors.email}
          />
          <div>
            <label htmlFor="edit_modal_event_type" className="block text-sm font-medium text-slate-700">Event type</label>
            <select
              id="edit_modal_event_type"
              {...register('event_type', { required: 'Event type is required' })}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
            >
              <option value="">Select event type</option>
              {eventTypes.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            {errors.event_type && <p className="mt-1 text-xs text-rose-600">{errors.event_type.message}</p>}
          </div>
          <Input label="Event date" type="date" {...register('event_date')} />
          <Input label="Expected delivery" type="date" {...register('expected_delivery_date')} />
          
          <div>
            <label htmlFor="edit_modal_lead_status" className="block text-sm font-medium text-slate-700">Lead status</label>
            <select
              id="edit_modal_lead_status"
              {...register('lead_status', { required: 'Lead status is required' })}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
            >
              {leadStatuses.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="edit_modal_pipeline_stage" className="block text-sm font-medium text-slate-700">Pipeline stage</label>
            <select
              id="edit_modal_pipeline_stage"
              {...register('pipeline_stage', { required: 'Pipeline stage is required' })}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
            >
              {pipelineStages.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
          
          <Input label="Deposit amount" type="number" step="0.01" min="0" {...register('deposit_amount')} />
          <Input label="Total amount" type="number" step="0.01" min="0" {...register('total_amount')} />
          
          <div className="sm:col-span-2">
            <label htmlFor="edit_modal_notes" className="block text-sm font-medium text-slate-700">Notes</label>
            <textarea
              id="edit_modal_notes"
              rows="3"
              {...register('notes')}
              className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
              placeholder="Session notes, deliverables, and preferences"
            />
          </div>
        </div>

        <div className="grid gap-2 grid-cols-3 rounded-2xl bg-slate-50 p-3 text-xs">
          <div>
            <p className="text-slate-500 font-semibold uppercase">Deposit</p>
            <p className="font-bold text-slate-900">{formatCurrency(depositAmount)}</p>
          </div>
          <div>
            <p className="text-slate-500 font-semibold uppercase">Balance</p>
            <p className="font-bold text-slate-900">{formatCurrency(balanceAmount)}</p>
          </div>
          <div>
            <p className="text-slate-500 font-semibold uppercase">Status</p>
            <p className="font-bold text-slate-900">{paymentStatus}</p>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" type="button" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
