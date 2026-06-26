import { Link } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Calendar, Layers, Clock, DollarSign, Users, TrendingUp, Sparkles, AlertCircle } from 'lucide-react'
import { Card } from '../components/Card'
import { Button } from '../components/Button'
import { Loader } from '../components/Loader'
import { useDashboardData } from '../hooks/useDashboardData'
import { formatCurrency, formatDate } from '../utils/format'
import { getDaysOverdue } from '../utils/client'

const chartColors = ['#0f172a', '#3b82f6', '#f97316', '#10b981', '#ef4444']

export function Dashboard() {
  const { loading, error, metrics } = useDashboardData()

  if (loading) {
    return <Loader label="Loading executive dashboard" />
  }

  if (error) {
    return (
      <Card className="border-rose-100 bg-rose-50/50">
        <p className="text-rose-700 font-medium">Unable to load dashboard metrics. Details: {error.message || 'Supabase request error'}</p>
      </Card>
    )
  }

  const metricCards = [
    { title: 'Total clients', value: metrics.totalClients, icon: <Users className="h-5 w-5 text-slate-500" />, sub: 'All logged contacts' },
    { title: 'Active projects', value: metrics.activeProjects, icon: <Layers className="h-5 w-5 text-slate-500" />, sub: 'Excludes Delivered stage' },
    { title: 'Upcoming shoots', value: metrics.upcomingShoots, icon: <Calendar className="h-5 w-5 text-slate-500" />, sub: 'Scheduled sessions' },
    { title: 'Pending deliveries', value: metrics.pendingDeliveries, icon: <Clock className="h-5 w-5 text-slate-500" />, sub: 'Overdue or editing sessions' },
    { title: 'Revenue this month', value: formatCurrency(metrics.revenueThisMonth), icon: <TrendingUp className="h-5 w-5 text-slate-500" />, sub: 'Total session fees value' },
    { title: 'Outstanding balance', value: formatCurrency(metrics.outstandingBalance), icon: <DollarSign className="h-5 w-5 text-rose-500" />, sub: 'Awaiting payment' },
  ]

  return (
    <div className="space-y-6">
      {/* Banner Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
              Executive Suite
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Studio Control Center</h1>
            <p className="mt-1 text-sm text-slate-500">Overview of studio sessions, pipeline status, and accounts receivable.</p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm text-slate-600">
            <span className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 font-medium">
              <Sparkles className="h-4 w-4 text-amber-500" /> Premium Workspace
            </span>
          </div>
        </div>
      </div>

      {/* Grid Metrics */}
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {metricCards.map((card) => (
          <Card key={card.title} className="rounded-3xl border-slate-200 p-5 shadow-sm space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{card.title}</p>
                <div className="rounded-xl bg-slate-50 p-2 border border-slate-100">{card.icon}</div>
              </div>
              <p className="mt-3 text-4xl font-extrabold text-slate-900 tracking-tight">{card.value}</p>
              <p className="mt-1.5 text-xs text-slate-400 font-medium">{card.sub}</p>
            </div>
            <div className="pt-3 border-t border-slate-100 mt-2">
              <Link to={card.title === 'Total clients' ? '/clients' : card.title === 'Active projects' ? '/pipeline' : '/payments'}>
                <Button variant="secondary" className="w-full rounded-xl text-xs py-1.5">View details</Button>
              </Link>
            </div>
          </Card>
        ))}
      </div>

      {/* Upcoming Shoots and Overdue Deliveries Grid */}
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="rounded-3xl border-slate-200 p-6 shadow-sm">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Upcoming shoots</p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">Next client sessions</h2>
              </div>
              <Link to="/clients" className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline">
                Browse all clients
              </Link>
            </div>
            <div className="space-y-3">
              {metrics.upcomingShootsList.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-slate-400 text-sm">
                  No upcoming shoots scheduled yet.
                </div>
              ) : (
                metrics.upcomingShootsList.map((client) => (
                  <div key={client.id} className="flex flex-col gap-3 rounded-2xl border border-slate-150 p-4 sm:flex-row sm:items-center sm:justify-between bg-white hover:bg-slate-50/40 transition">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-slate-900 text-sm">{client.client_name}</p>
                      <p className="text-xs text-slate-500 font-medium">{client.event_type || 'Event'}</p>
                    </div>
                    <div className="space-y-0.5 text-left sm:text-right">
                      <p className="text-[10px] uppercase font-bold text-slate-400">Event date</p>
                      <p className="font-semibold text-slate-800 text-xs">{formatDate(client.event_date)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </Card>

        <Card className="rounded-3xl border-slate-200 p-6 shadow-sm">
          <div className="space-y-4">
            <div className="border-b border-slate-100 pb-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pending deliveries</p>
              <h2 className="mt-1 text-lg font-bold text-slate-900">Clients awaiting delivery</h2>
            </div>
            {metrics.pendingDeliveriesList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-slate-400 text-sm">
                No overdue deliveries right now.
              </div>
            ) : (
              <div className="space-y-3">
                {metrics.pendingDeliveriesList.map((client) => (
                  <div key={client.id} className="rounded-2xl border border-slate-150 p-4 bg-white hover:bg-slate-50/40 transition">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-semibold text-slate-900 text-sm">{client.client_name}</p>
                        <p className="text-xs text-slate-500">Expected {formatDate(client.expected_delivery_date)}</p>
                      </div>
                      <div className="rounded-xl bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 inline-flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {getDaysOverdue(client.expected_delivery_date)} day{getDaysOverdue(client.expected_delivery_date) === 1 ? '' : 's'} overdue
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-3xl border-slate-200 p-6 shadow-sm space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Analytics</p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">Pipeline distribution & monthly revenue</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="h-64 flex flex-col justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Pipeline stage distribution</p>
              {metrics.pipelineDistribution.length === 0 ? (
                <div className="flex-1 mt-3 flex items-center justify-center rounded-2xl border border-dashed border-slate-100 bg-slate-50 text-slate-400 text-xs py-10">No data</div>
              ) : (
                <ResponsiveContainer width="100%" height="90%">
                  <PieChart>
                    <Pie data={metrics.pipelineDistribution} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={4}>
                      {metrics.pipelineDistribution.map((entry, index) => (
                        <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} iconSize={8} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="h-64 flex flex-col justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Monthly revenue trends</p>
              {metrics.monthlyRevenue.length === 0 ? (
                <div className="flex-1 mt-3 flex items-center justify-center rounded-2xl border border-dashed border-slate-100 bg-slate-50 text-slate-400 text-xs py-10">No data</div>
              ) : (
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={metrics.monthlyRevenue} margin={{ top: 10, right: 0, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} style={{ fontSize: 10 }} />
                    <YAxis tickLine={false} axisLine={false} style={{ fontSize: 10 }} />
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                    <Bar dataKey="value" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </Card>

        <Card className="rounded-3xl border-slate-200 p-6 shadow-sm space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Lead progress</p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">Statuses & event volumes</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="h-64 flex flex-col justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Lead distribution status</p>
              {metrics.leadDistribution.length === 0 ? (
                <div className="flex-1 mt-3 flex items-center justify-center rounded-2xl border border-dashed border-slate-100 bg-slate-50 text-slate-400 text-xs py-10">No data</div>
              ) : (
                <ResponsiveContainer width="100%" height="90%">
                  <PieChart>
                    <Pie data={metrics.leadDistribution} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={4}>
                      {metrics.leadDistribution.map((entry, index) => (
                        <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} iconSize={8} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="h-64 flex flex-col justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Event Volume Trends</p>
              {metrics.upcomingEvents.length === 0 ? (
                <div className="flex-1 mt-3 flex items-center justify-center rounded-2xl border border-dashed border-slate-100 bg-slate-50 text-slate-400 text-xs py-10">No data</div>
              ) : (
                <ResponsiveContainer width="100%" height="90%">
                  <AreaChart data={metrics.upcomingEvents} margin={{ top: 10, right: 0, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" tickLine={false} axisLine={false} style={{ fontSize: 10 }} />
                    <YAxis tickLine={false} axisLine={false} style={{ fontSize: 10 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="value" stroke="#2563eb" fill="url(#colorValue)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Clients List */}
      <Card className="rounded-3xl border-slate-200 p-6 shadow-sm">
        <div className="space-y-4">
          <div className="border-b border-slate-100 pb-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Latest activity</p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">Recent enquiries and bookings</h2>
          </div>
          {metrics.recentClients.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-slate-400 text-sm">
              No clients found yet.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {metrics.recentClients.map((client) => (
                <div key={client.id} className="rounded-2xl border border-slate-150 p-4 bg-white hover:bg-slate-50/40 transition flex flex-col justify-between h-28">
                  <div>
                    <p className="font-semibold text-slate-900 text-sm truncate">{client.client_name}</p>
                    <p className="text-xs text-slate-400 font-semibold uppercase mt-0.5">{client.event_type || 'Event'}</p>
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium pt-2 border-t border-slate-50">
                    Added {formatDate(client.created_at)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
