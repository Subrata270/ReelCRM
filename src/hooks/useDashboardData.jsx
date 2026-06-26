import { useEffect, useMemo, useState } from 'react'
import { getAllClients } from '../services/clientService'
import { useRealtimeClients } from './useRealtimeClients'
import { calculateBalance, getDaysOverdue, getPaymentStatus, isCurrentMonth, isPendingDelivery, isUpcomingShoot } from '../utils/client'

export function useDashboardData() {
  const refreshKey = useRealtimeClients()
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setLoading(true)
      const { data, error: requestError } = await getAllClients()
      if (!controller.signal.aborted) {
        setClients(data ?? [])
        setLoading(false)
      }
      if (requestError) {
        setError(requestError)
      }
    }
    load()
    return () => controller.abort()
  }, [refreshKey])

  const metrics = useMemo(() => {
    const today = new Date()
    const currentMonth = today.getMonth()
    const currentYear = today.getFullYear()

    const totalClients = clients.length
    const pipelineDistribution = []
    const leadDistribution = []
    const monthlyRevenueMap = new Map()
    const upcomingEventsMap = new Map()
    const upcomingShoots = []
    const pendingDeliveries = []
    const recentClients = [...clients].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5)

    const allLeadStatuses = new Map()
    const allPipelineStages = new Map()

    let activeProjects = 0
    let revenueThisMonth = 0
    let outstandingBalance = 0

    clients.forEach((client) => {
      const eventDate = client.event_date ? new Date(client.event_date) : null
      const expectedDelivery = client.expected_delivery_date ? new Date(client.expected_delivery_date) : null
      const balance = calculateBalance(client.total_amount, client.deposit_amount)
      const paymentStatus = getPaymentStatus(client.deposit_amount, balance, client.payment_status)

      if (client.pipeline_stage && client.pipeline_stage !== 'Delivered') {
        activeProjects += 1
      }

      if (isUpcomingShoot(eventDate)) {
        upcomingShoots.push(client)
        const label = eventDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
        upcomingEventsMap.set(label, (upcomingEventsMap.get(label) ?? 0) + 1)
      }

      if (isPendingDelivery(client.pipeline_stage, expectedDelivery)) {
        pendingDeliveries.push(client)
      }

      if (eventDate && isCurrentMonth(eventDate, currentMonth, currentYear)) {
        revenueThisMonth += Number(client.total_amount) || 0
      }

      if (balance > 0) {
        outstandingBalance += balance
      }

      if (client.pipeline_stage) {
        allPipelineStages.set(client.pipeline_stage, (allPipelineStages.get(client.pipeline_stage) ?? 0) + 1)
      }
      if (client.lead_status) {
        allLeadStatuses.set(client.lead_status, (allLeadStatuses.get(client.lead_status) ?? 0) + 1)
      }

      if (eventDate) {
        const monthKey = `${eventDate.getFullYear()}-${String(eventDate.getMonth() + 1).padStart(2, '0')}`
        monthlyRevenueMap.set(monthKey, (monthlyRevenueMap.get(monthKey) ?? 0) + (Number(client.total_amount) || 0))
      }
    })

    for (const [pipeline_stage, value] of allPipelineStages.entries()) {
      pipelineDistribution.push({ name: pipeline_stage, value })
    }
    for (const [lead_status, value] of allLeadStatuses.entries()) {
      leadDistribution.push({ name: lead_status, value })
    }

    const monthlyRevenue = Array.from(monthlyRevenueMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, value]) => {
        const [year, month] = key.split('-')
        const label = new Date(Number(year), Number(month) - 1).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })
        return { name: label, value }
      })

    const upcomingEvents = Array.from(upcomingEventsMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, value]) => ({ name, value }))

    return {
      totalClients,
      activeProjects,
      upcomingShoots: upcomingShoots.length,
      pendingDeliveries: pendingDeliveries.length,
      revenueThisMonth,
      outstandingBalance,
      pipelineDistribution,
      leadDistribution,
      monthlyRevenue,
      upcomingEvents,
      recentClients,
      upcomingShootsList: upcomingShoots.sort((a, b) => new Date(a.event_date) - new Date(b.event_date)).slice(0, 6),
      pendingDeliveriesList: pendingDeliveries.sort((a, b) => new Date(a.expected_delivery_date) - new Date(b.expected_delivery_date)).slice(0, 6),
    }
  }, [clients])

  return { clients, loading, error, metrics }
}
