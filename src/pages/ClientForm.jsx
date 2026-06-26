import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save, User, Mail, Phone, Calendar, ClipboardList } from 'lucide-react'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Input } from '../components/Input'
import { Loader } from '../components/Loader'
import { useToast } from '../hooks/useToast'
import { createClient, getClientById, updateClient } from '../services/clientService'
import { calculateBalance, getPaymentStatus } from '../utils/client'
import { formatCurrency } from '../utils/currency'
import { eventTypes, leadStatuses, pipelineStages, paymentStatuses } from '../types'

const defaultValues = {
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
  balance_amount: '0',
  total_amount: '0',
  payment_status: 'Pending',
}

export function ClientForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({ defaultValues })

  const depositAmount = watch('deposit_amount')
  const totalAmount = watch('total_amount')
  const balanceAmount = calculateBalance(totalAmount, depositAmount)
  const paymentStatus = getPaymentStatus(depositAmount, balanceAmount)

  useEffect(() => {
    setValue('balance_amount', balanceAmount)
    setValue('payment_status', paymentStatus)
  }, [balanceAmount, paymentStatus, setValue])

  useEffect(() => {
    if (!isEdit) return

    const loadClient = async () => {
      setLoading(true)
      const { data, error } = await getClientById(id)
      setLoading(false)
      if (error || !data) {
        showToast({ title: 'Unable to load client', description: error?.message, variant: 'danger' })
        return
      }
      reset({
        client_name: data.client_name || '',
        phone: data.phone || '',
        email: data.email || '',
        event_type: data.event_type || '',
        event_date: data.event_date || '',
        notes: data.notes || '',
        lead_status: data.lead_status || '',
        pipeline_stage: data.pipeline_stage || '',
        expected_delivery_date: data.expected_delivery_date || '',
        deposit_amount: data.deposit_amount ?? '',
        balance_amount: data.balance_amount ?? '',
        total_amount: data.total_amount ?? '',
        payment_status: data.payment_status || '',
      })
    }

    loadClient()
  }, [id, isEdit, reset, showToast])

  const onSubmit = async (values) => {
    setSaving(true)
    const payload = {
      ...values,
      deposit_amount: Number(values.deposit_amount) || 0,
      total_amount: Number(values.total_amount) || 0,
      balance_amount: balanceAmount,
      payment_status: paymentStatus,
    }
    const action = isEdit ? updateClient(id, payload) : createClient(payload)
    const { error } = await action
    setSaving(false)
    if (error) {
      showToast({ title: 'Unable to save client', description: error.message, variant: 'danger' })
      return
    }
    showToast({ title: `Client ${isEdit ? 'updated' : 'created'} successfully`, variant: 'success' })
    navigate('/clients')
  }

  if (loading) {
    return <Loader label="Loading client details" />
  }

  return (
    <Card className="rounded-3xl border-slate-200 p-6 shadow-sm">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
            {isEdit ? 'Update Form' : 'Creation Form'}
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {isEdit ? 'Update Client Profile' : 'Register New Client Session'}
          </h1>
        </div>
        <Link to="/clients">
          <Button variant="secondary" className="inline-flex items-center gap-2 rounded-2xl">
            <ArrowLeft className="h-4 w-4" /> Cancel
          </Button>
        </Link>
      </div>

      <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
        <div className="grid gap-6 lg:grid-cols-2">
          <Input 
            label="Client name" 
            placeholder="Jane Doe" 
            icon={<User className="h-4 w-4 text-slate-400" />}
            {...register('client_name', { required: 'Name is required' })} 
            error={errors.client_name} 
          />
          <Input 
            label="Phone number" 
            placeholder="(555) 123-4567" 
            icon={<Phone className="h-4 w-4 text-slate-400" />}
            {...register('phone', { required: 'Phone is required' })} 
            error={errors.phone} 
          />
          <Input 
            label="Email address" 
            type="email" 
            placeholder="studio@example.com" 
            icon={<Mail className="h-4 w-4 text-slate-400" />}
            {...register('email', { required: 'Email is required' })} 
            error={errors.email} 
          />
          <div>
            <label htmlFor="event_type" className="block text-sm font-medium text-slate-700">Event type</label>
            <select
              id="event_type"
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
          />
          <Input 
            label="Expected delivery date" 
            type="date" 
            icon={<Calendar className="h-4 w-4 text-slate-400" />}
            {...register('expected_delivery_date')} 
          />
          <div className="lg:col-span-2">
            <label htmlFor="notes" className="block text-sm font-medium text-slate-700">Notes & Brand Preferences</label>
            <textarea
              id="notes"
              rows="4"
              {...register('notes')}
              className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
              placeholder="Add event notes, deliverables and client preferences"
            />
          </div>
          <div>
            <label htmlFor="lead_status" className="block text-sm font-medium text-slate-700">Lead status</label>
            <select
              id="lead_status"
              {...register('lead_status', { required: 'Lead status is required' })}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
            >
              {leadStatuses.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            {errors.lead_status && <p className="mt-1 text-xs text-rose-600">{errors.lead_status.message}</p>}
          </div>
          <div>
            <label htmlFor="pipeline_stage" className="block text-sm font-medium text-slate-700">Pipeline stage</label>
            <select
              id="pipeline_stage"
              {...register('pipeline_stage', { required: 'Pipeline stage is required' })}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
            >
              {pipelineStages.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            {errors.pipeline_stage && <p className="mt-1 text-xs text-rose-600">{errors.pipeline_stage.message}</p>}
          </div>
          <div>
            <label htmlFor="payment_status" className="block text-sm font-medium text-slate-700">Payment status</label>
            <select
              id="payment_status"
              {...register('payment_status', { required: 'Payment status is required' })}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
            >
              {paymentStatuses.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            {errors.payment_status && <p className="mt-1 text-xs text-rose-600">{errors.payment_status.message}</p>}
          </div>
          <Input label="Deposit amount" type="number" step="0.01" min="0" {...register('deposit_amount')} />
          <Input label="Total amount" type="number" step="0.01" min="0" {...register('total_amount')} />
          <Input label="Balance amount" type="number" step="0.01" min="0" value={balanceAmount} readOnly />
        </div>

        <div className="grid gap-4 sm:grid-cols-3 rounded-3xl bg-slate-50 p-5 border border-slate-100">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <ClipboardList className="h-4 w-4" /> Deposit
            </p>
            <p className="mt-2 text-xl font-bold text-slate-900">{formatCurrency(depositAmount)}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <ClipboardList className="h-4 w-4" /> Calculated Balance
            </p>
            <p className="mt-2 text-xl font-bold text-slate-900">{formatCurrency(balanceAmount)}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <ClipboardList className="h-4 w-4" /> Calculated Payment Status
            </p>
            <p className="mt-2 text-xl font-bold text-slate-900">{paymentStatus}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end border-t border-slate-100 pt-5">
          <Link to="/clients" className="w-full sm:w-auto">
            <Button variant="secondary" className="w-full rounded-xl py-2.5">Cancel</Button>
          </Link>
          <Button type="submit" className="w-full sm:w-auto rounded-xl py-2.5" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Update client' : 'Create client'}
          </Button>
        </div>
      </form>
    </Card>
  )
}
