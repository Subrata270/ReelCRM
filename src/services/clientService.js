import { supabase } from './supabaseClient'
import { calculateBalance, getPaymentStatus, parseNumber } from '../utils/client'

const clientSearchFields = ['client_name', 'email', 'phone', 'event_type', 'notes']
const clientSelectFields = `id, client_name, email, phone, event_type, event_date, expected_delivery_date, notes, lead_status, pipeline_stage, deposit_amount, balance_amount, total_amount, payment_status, created_at, updated_at`

function sanitizeFilters(filters) {
  return {
    lead_status: Array.isArray(filters?.lead_status) ? filters.lead_status : filters?.lead_status ? [filters.lead_status] : [],
    pipeline_stage: Array.isArray(filters?.pipeline_stage) ? filters.pipeline_stage : filters?.pipeline_stage ? [filters.pipeline_stage] : [],
    payment_status: Array.isArray(filters?.payment_status) ? filters.payment_status : filters?.payment_status ? [filters.payment_status] : [],
    event_date_from: filters?.event_date_from || null,
    event_date_to: filters?.event_date_to || null,
    upcomingShoots: Boolean(filters?.upcomingShoots),
    pendingDeliveries: Boolean(filters?.pendingDeliveries),
  }
}

function applyFilters(query, filters) {
  const sanitized = sanitizeFilters(filters)

  if (sanitized.lead_status.length) {
    query = query.in('lead_status', sanitized.lead_status)
  }
  if (sanitized.pipeline_stage.length) {
    query = query.in('pipeline_stage', sanitized.pipeline_stage)
  }
  if (sanitized.payment_status.length) {
    query = query.in('payment_status', sanitized.payment_status)
  }
  if (sanitized.event_date_from) {
    query = query.gte('event_date', sanitized.event_date_from)
  }
  if (sanitized.event_date_to) {
    query = query.lte('event_date', sanitized.event_date_to)
  }

  if (sanitized.upcomingShoots) {
    const today = new Date().toISOString().split('T')[0]
    query = query.gte('event_date', today)
  }

  if (sanitized.pendingDeliveries) {
    const today = new Date().toISOString().split('T')[0]
    query = query.eq('pipeline_stage', 'Editing').lt('expected_delivery_date', today)
  }

  return query
}

export async function getClients({ search = '', filters = {}, page = 1, pageSize = 10, sortBy = 'event_date', sortOrder = 'desc' } = {}) {
  let query = supabase
    .from('clients')
    .select(clientSelectFields, { count: 'exact' })
    .order(sortBy, { ascending: sortOrder === 'asc' })

  if (search) {
    const orFilter = clientSearchFields.map((field) => `${field}.ilike.%${search}%`).join(',')
    query = query.or(orFilter)
  }

  query = applyFilters(query, filters)

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  const { data, error, count } = await query.range(from, to)
  return { data, error, count }
}

export async function getAllClients() {
  const { data, error } = await supabase.from('clients').select(clientSelectFields)
  return { data, error }
}

export async function getClientById(id) {
  const { data, error } = await supabase.from('clients').select(clientSelectFields).eq('id', id).single()
  return { data, error }
}

export async function createClient(payload) {
  const totalAmount = parseNumber(payload.total_amount)
  const depositAmount = parseNumber(payload.deposit_amount)
  const balanceAmount = calculateBalance(totalAmount, depositAmount)
  const paymentStatus = getPaymentStatus(depositAmount, balanceAmount)

  const record = {
    ...payload,
    total_amount: totalAmount,
    deposit_amount: depositAmount,
    balance_amount: balanceAmount,
    payment_status: paymentStatus,
  }

  const { data, error } = await supabase.from('clients').insert([record]).select().single()
  return { data, error }
}

export async function updateClient(id, payload) {
  const totalAmount = payload.total_amount !== undefined ? parseNumber(payload.total_amount) : undefined
  const depositAmount = payload.deposit_amount !== undefined ? parseNumber(payload.deposit_amount) : undefined
  const balanceAmount = payload.balance_amount !== undefined ? parseNumber(payload.balance_amount) : undefined

  const updatedPayload = { ...payload }

  if (totalAmount !== undefined || depositAmount !== undefined) {
    const computedTotal = totalAmount !== undefined ? totalAmount : parseNumber(payload.total_amount)
    const computedDeposit = depositAmount !== undefined ? depositAmount : parseNumber(payload.deposit_amount)
    updatedPayload.balance_amount = calculateBalance(computedTotal, computedDeposit)
    updatedPayload.total_amount = computedTotal
    updatedPayload.deposit_amount = computedDeposit
    updatedPayload.payment_status = getPaymentStatus(computedDeposit, updatedPayload.balance_amount)
  }

  const { data, error } = await supabase.from('clients').update(updatedPayload).eq('id', id).select().single()
  return { data, error }
}

export async function deleteClient(id) {
  const { error } = await supabase.from('clients').delete().eq('id', id)
  return { error }
}
