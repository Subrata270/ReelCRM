import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Save, Edit3, User, Mail, Phone, Calendar, ClipboardList } from 'lucide-react'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Badge } from '../components/Badge'
import { Input } from '../components/Input'
import { Loader } from '../components/Loader'
import { useToast } from '../hooks/useToast'
import { getClientById, updateClient } from '../services/clientService'
import { formatCurrency, formatDate } from '../utils/format'
import { calculateBalance, getPaymentStatus, parseClientNotes, serializeClientNotes } from '../utils/client'
import { eventTypes, leadStatuses, pipelineStages, paymentStatuses } from '../types'

export function ClientDetail() {
  const { id } = useParams()
  const [client, setClient] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const { showToast } = useToast()

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      client_name: '',
      email: '',
      phone: '',
      event_type: '',
      event_date: '',
      expected_delivery_date: '',
      notes: '',
      lead_status: '',
      pipeline_stage: '',
      deposit_amount: '',
      total_amount: '',
      balance_amount: '',
      payment_status: '',
    },
  })

  const depositAmount = watch('deposit_amount')
  const totalAmount = watch('total_amount')
  const balanceAmount = calculateBalance(totalAmount, depositAmount)
  const paymentStatus = getPaymentStatus(depositAmount, balanceAmount)

  useEffect(() => {
    async function loadClient() {
      setLoading(true)
      const { data, error } = await getClientById(id)
      setLoading(false)
      if (error) {
        showToast({ title: 'Unable to load client', description: error.message, variant: 'danger' })
        return
      }
      setClient(data)
      const parsedNotes = parseClientNotes(data.notes)
      reset({
        client_name: data.client_name || '',
        email: data.email || '',
        phone: data.phone || '',
        event_type: data.event_type || '',
        event_date: data.event_date || '',
        expected_delivery_date: data.expected_delivery_date || '',
        notes: parsedNotes.text,
        lead_status: data.lead_status || '',
        pipeline_stage: data.pipeline_stage || '',
        deposit_amount: data.deposit_amount ?? '',
        total_amount: data.total_amount ?? '',
        balance_amount: data.balance_amount ?? '',
        payment_status: data.payment_status || '',
      })
    }
    loadClient()
  }, [id, reset, showToast])

  const onSubmit = async (values) => {
    setSaving(true)
    const parsedNotes = parseClientNotes(client.notes)
    const payload = {
      ...values,
      deposit_amount: Number(values.deposit_amount) || 0,
      total_amount: Number(values.total_amount) || 0,
      balance_amount: balanceAmount,
      payment_status: paymentStatus,
      notes: serializeClientNotes(values.notes, parsedNotes.metadata)
    }
    const { error } = await updateClient(id, payload)
    setSaving(false)
    if (error) {
      showToast({ title: 'Update failed', description: error.message, variant: 'danger' })
      return
    }
    setClient({ ...client, ...payload })
    setEditing(false)
    showToast({ title: 'Client updated successfully', variant: 'success' })
  }

  if (loading) {
    return <Loader label="Retrieving client profile" />
  }

  if (!client) {
    return (
      <Card>
        <p className="text-slate-600">Client record not found.</p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Banner / Control Action Panel */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
            Client Details
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{client.client_name}</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/clients" className="inline-flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200 transition">
            <ArrowLeft className="h-4 w-4" /> Back to ledger
          </Link>
          <button
            type="button"
            onClick={() => setEditing((value) => !value)}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition"
          >
            <Edit3 className="h-4 w-4" /> {editing ? 'Cancel' : 'Edit profile'}
          </button>
        </div>
      </div>

      {/* Main Profile Form Card */}
      <Card className="rounded-3xl p-6 shadow-sm border-slate-200">
        <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div className="grid gap-6 lg:grid-cols-2">
            <Input 
              label="Client name" 
              icon={<User className="h-4 w-4 text-slate-400" />}
              {...register('client_name', { required: 'Name is required' })} 
              error={errors.client_name} 
              disabled={!editing} 
            />
            <Input 
              label="Email address" 
              type="email" 
              icon={<Mail className="h-4 w-4 text-slate-400" />}
              {...register('email', { required: 'Email is required' })} 
              error={errors.email}
              disabled={!editing} 
            />
            <Input 
              label="Phone number" 
              icon={<Phone className="h-4 w-4 text-slate-400" />}
              {...register('phone', { required: 'Phone is required' })} 
              error={errors.phone}
              disabled={!editing} 
            />
            <div>
              <label htmlFor="event_type" className="block text-sm font-medium text-slate-700">Event type</label>
              <select
                id="event_type"
                disabled={!editing}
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
            <Input 
              label="Event date" 
              type="date" 
              icon={<Calendar className="h-4 w-4 text-slate-400" />}
              {...register('event_date')} 
              disabled={!editing} 
            />
            <Input 
              label="Expected delivery" 
              type="date" 
              icon={<Calendar className="h-4 w-4 text-slate-400" />}
              {...register('expected_delivery_date')} 
              disabled={!editing} 
            />
            <div className="lg:col-span-2">
              <label htmlFor="notes" className="block text-sm font-medium text-slate-700">Notes & Session Requests</label>
              <textarea
                id="notes"
                rows="4"
                disabled={!editing}
                {...register('notes')}
                className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                placeholder="Add session notes, brand preferences, and delivery requests"
              />
            </div>
            <div>
              <label htmlFor="lead_status" className="block text-sm font-medium text-slate-700">Lead status</label>
              <select
                id="lead_status"
                disabled={!editing}
                {...register('lead_status')}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
              >
                {leadStatuses.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pipeline_stage" className="block text-sm font-medium text-slate-700">Pipeline stage</label>
              <select
                id="pipeline_stage"
                disabled={!editing}
                {...register('pipeline_stage')}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
              >
                {pipelineStages.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="payment_status" className="block text-sm font-medium text-slate-700">Payment status</label>
              <select
                id="payment_status"
                disabled={!editing}
                {...register('payment_status')}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
              >
                {paymentStatuses.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
            <Input label="Deposit amount" type="number" step="0.01" min="0" {...register('deposit_amount')} disabled={!editing} />
            <Input label="Total amount" type="number" step="0.01" min="0" {...register('total_amount')} disabled={!editing} />
            <div>
              <Input label="Balance amount" type="number" value={balanceAmount} disabled />
            </div>
            <div className="lg:col-span-2">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <ClipboardList className="h-4 w-4" /> Financial Summary
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-slate-500">Deposit Paid</p>
                    <p className="mt-2 text-xl font-bold text-slate-900">{formatCurrency(depositAmount)}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-slate-500">Outstanding Balance</p>
                    <p className="mt-2 text-xl font-bold text-slate-900">{formatCurrency(balanceAmount)}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-slate-500">Payment Status</p>
                    <div className="mt-2">
                      <Badge variant={paymentStatus === 'Paid' ? 'success' : paymentStatus === 'Partial' ? 'warning' : 'default'}>{paymentStatus}</Badge>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {editing && (
            <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
              <Button variant="secondary" className="rounded-xl px-5 py-2.5" type="button" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" className="rounded-xl px-5 py-2.5" disabled={saving}>
                <Save className="mr-2 h-4 w-4" /> {saving ? 'Saving...' : 'Save changes'}
              </Button>
            </div>
          )}
        </form>
      </Card>

      {!editing && (
        <Card className="rounded-3xl p-6 shadow-sm border-slate-200">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Special Notes & Logged Preferences</p>
            <p className="mt-4 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{parseClientNotes(client.notes).text || 'No special requests or session notes recorded.'}</p>
          </div>
        </Card>
      )}
    </div>
  )
}
