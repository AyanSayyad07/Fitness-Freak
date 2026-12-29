import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getDashboardSummary,
  getClients,
  getPayments,
  getYogaSessions,
  getMembershipsByStatus,
  getLeads,
} from './services/api'
import {
  ArrowRightIcon,
  AttendanceIcon,
  CalendarIcon,
  ClientsIcon,
  LeadsIcon,
  MembershipsIcon,
  PaymentsIcon,
  RefreshIcon,
  YogaIcon,
} from './components/Icons'
import {
  AlertBanner,
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  StatCard,
  StatusBadge,
} from './components/UI'
import { RadialBreakdownChart, VerticalBarChart } from './components/Charts'

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

function getToday() {
  return new Date().toLocaleDateString('en-CA', {
    timeZone: 'Asia/Kolkata',
  })
}

function formatDate(value) {
  if (!value) return 'Date unavailable'

  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
}

function formatTime(value) {
  if (!value) return ''

  return new Date(value).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  })
}

function getArray(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.content)) return data.content
  if (Array.isArray(data?.data)) return data.data
  return []
}

function DashboardPage({ credentials, onNavigate }) {
  const [summary, setSummary] = useState(null)
  const [clients, setClients] = useState([])
  const [payments, setPayments] = useState([])
  const [sessions, setSessions] = useState([])
  const [memberships, setMemberships] = useState([])
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDashboard = useCallback(async () => {
    const requests = await Promise.allSettled([
      getDashboardSummary(credentials),
      getClients(credentials),
      getPayments(credentials),
      getYogaSessions(credentials),
      getMembershipsByStatus(credentials, 'ACTIVE'),
      getMembershipsByStatus(credentials, 'PENDING'),
      getLeads(credentials),
    ])

    const [
      summaryResult,
      clientsResult,
      paymentsResult,
      sessionsResult,
      activeMembershipsResult,
      pendingMembershipsResult,
      leadsResult,
    ] = requests

    const nextSummary =
      summaryResult.status === 'fulfilled' ? summaryResult.value : null
    const nextClients =
      clientsResult.status === 'fulfilled' ? getArray(clientsResult.value) : []
    const nextPayments =
      paymentsResult.status === 'fulfilled' ? getArray(paymentsResult.value) : []
    const nextSessions =
      sessionsResult.status === 'fulfilled' ? getArray(sessionsResult.value) : []
    const nextMemberships = [
      ...(activeMembershipsResult.status === 'fulfilled'
        ? getArray(activeMembershipsResult.value)
        : []),
      ...(pendingMembershipsResult.status === 'fulfilled'
        ? getArray(pendingMembershipsResult.value)
        : []),
    ]
    const nextLeads =
      leadsResult.status === 'fulfilled' ? getArray(leadsResult.value) : []

    const failures = requests.filter((item) => item.status === 'rejected')
    let nextError = ''
    if (failures.length === requests.length) {
      nextError = 'Unable to load dashboard data. Please try again.'
    } else if (failures.length > 0) {
      nextError =
        'Some dashboard information could not be loaded. Other available information is displayed.'
    }

    return {
      nextSummary,
      nextClients,
      nextPayments,
      nextSessions,
      nextMemberships,
      nextLeads,
      nextError,
    }
  }, [credentials])

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    const res = await fetchDashboard()
    setSummary(res.nextSummary)
    setClients(res.nextClients)
    setPayments(res.nextPayments)
    setSessions(res.nextSessions)
    setMemberships(res.nextMemberships)
    setLeads(res.nextLeads)
    setError(res.nextError)
    setLoading(false)
  }, [fetchDashboard])

  useEffect(() => {
    let active = true
    fetchDashboard().then((res) => {
      if (!active) return
      setSummary(res.nextSummary)
      setClients(res.nextClients)
      setPayments(res.nextPayments)
      setSessions(res.nextSessions)
      setMemberships(res.nextMemberships)
      setLeads(res.nextLeads)
      setError(res.nextError)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [fetchDashboard])

  const today = getToday()

  const dashboardData = useMemo(() => {
    const completedPayments = payments.filter(
      (payment) => payment.paymentStatus === 'COMPLETED'
    )

    const revenue = completedPayments.reduce(
      (total, payment) => total + Number(payment.amount || 0),
      0
    )

    const outstandingDues = memberships.reduce(
      (total, membership) =>
        total + Math.max(0, Number(membership.remainingAmount || 0)),
      0
    )

    const recentClients = [...clients]
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      )
      .slice(0, 5)

    const recentLeads = leads.slice(0, 5)

    const upcomingSessions = sessions
      .filter(
        (session) =>
          session.sessionDate >= today &&
          session.status === 'SCHEDULED'
      )
      .sort((a, b) => {
        const first = a.startAt || `${a.sessionDate}T00:00:00`
        const second = b.startAt || `${b.sessionDate}T00:00:00`
        return new Date(first) - new Date(second)
      })
      .slice(0, 5)

    const expiryDate = new Date(`${today}T00:00:00+05:30`)
    expiryDate.setDate(expiryDate.getDate() + 30)

    const lastExpiryDate = expiryDate.toLocaleDateString('en-CA', {
      timeZone: 'Asia/Kolkata',
    })

    const expiringMemberships = memberships
      .filter(
        (membership) =>
          membership.status === 'ACTIVE' &&
          membership.endDate >= today &&
          membership.endDate <= lastExpiryDate
      )
      .sort((a, b) => a.endDate.localeCompare(b.endDate))
      .slice(0, 5)

    // Aggregate real completed payments by payment date (day) for the bar chart
    const dailyMap = new Map()
    completedPayments
      .filter((p) => p.paymentDate)
      .sort((a, b) => new Date(a.paymentDate) - new Date(b.paymentDate))
      .forEach((p) => {
        const dateObj = new Date(p.paymentDate)
        const key = dateObj.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
        const shortLabel = dateObj.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          timeZone: 'Asia/Kolkata',
        })
        const existing = dailyMap.get(key) || { label: key, shortLabel, value: 0, secondary: 0 }
        existing.value += Number(p.amount || 0)
        existing.secondary += 1
        dailyMap.set(key, existing)
      })

    const paymentSeries = Array.from(dailyMap.values()).map((entry) => ({
      label: entry.shortLabel,
      shortLabel: entry.shortLabel,
      value: entry.value,
    }))

    // Breakdown of active vs pending memberships + lead pipeline from real records
    const activeMembershipCount = memberships.filter((m) => m.status === 'ACTIVE').length
    const pendingMembershipCount = memberships.filter((m) => m.status === 'PENDING').length
    const newLeadsCount = leads.filter((l) => l.status === 'NEW').length
    const convertedLeadsCount = leads.filter((l) => l.status === 'CONVERTED').length

    const breakdownSegments = [
      { label: 'Active Memberships', value: activeMembershipCount, color: '#4355f6' },
      { label: 'Pending Memberships', value: pendingMembershipCount, color: '#f59e0b' },
      { label: 'New Leads', value: newLeadsCount, color: '#6b54f6' },
      { label: 'Converted Leads', value: convertedLeadsCount, color: '#16935c' },
    ]

    return {
      revenue,
      outstandingDues,
      recentClients,
      recentLeads,
      upcomingSessions,
      expiringMemberships,
      paymentSeries,
      breakdownSegments,
      breakdownTotal:
        activeMembershipCount +
        pendingMembershipCount +
        newLeadsCount +
        convertedLeadsCount,
    }
  }, [clients, payments, sessions, memberships, leads, today])

  const quickActions = [
    { label: 'Manage Clients', icon: ClientsIcon, page: 'Clients' },
    { label: 'Mark Attendance', icon: AttendanceIcon, page: 'Attendance' },
    { label: 'Record Payment', icon: PaymentsIcon, page: 'Payments' },
    { label: 'Yoga Classes', icon: YogaIcon, page: 'Yoga Classes' },
  ]

  if (loading) {
    return <LoadingState message="Loading studio dashboard..." rows={5} />
  }

  return (
    <div className="ff-page-stack">
      <PageHeader
        eyebrow="Studio Overview"
        title="Welcome back"
        subtitle="Here is what is happening across your gym and yoga studio today."
        meta={
          <>
            <CalendarIcon size={14} />
            <span>{formatDate(`${today}T00:00:00`)}</span>
          </>
        }
        actions={
          <button
            type="button"
            className="ff-btn ff-btn-secondary"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshIcon size={15} />
            Refresh
          </button>
        }
      />

      {error && (
        <AlertBanner
          type="warning"
          message={error}
          action={
            error.startsWith('Unable') && (
              <button
                type="button"
                className="ff-btn ff-btn-secondary ff-btn-sm"
                onClick={loadDashboard}
              >
                Try Again
              </button>
            )
          }
        />
      )}

      {/* Primary KPI Row (Reference-inspired Featured Hero + White KPI Cards) */}
      <section className="ff-stats-grid">
        <StatCard
          featured
          label="Revenue Collected"
          value={currency.format(dashboardData.revenue)}
          description="From completed payments"
          icon={<PaymentsIcon size={19} />}
          badge={{ text: `${summary?.completedPayments ?? 0} payments` }}
          onClick={() => onNavigate('Payments')}
        />

        <StatCard
          label="Active Memberships"
          value={summary?.activeMemberships ?? 0}
          description="Currently active plans"
          icon={<MembershipsIcon size={19} />}
          tone="green"
          badge={{ text: 'Active', tone: 'success' }}
          onClick={() => onNavigate('Memberships')}
        />

        <StatCard
          label="Today's Attendance"
          value={summary?.todayCheckIns ?? 0}
          description="Check-ins recorded today"
          icon={<AttendanceIcon size={19} />}
          tone="amber"
          badge={{ text: 'Live', tone: 'warning' }}
          onClick={() => onNavigate('Attendance')}
        />

        <StatCard
          label="Total Clients"
          value={summary?.totalClients ?? 0}
          description="Registered studio members"
          icon={<ClientsIcon size={19} />}
          tone="purple"
          badge={{ text: 'Directory', tone: 'info' }}
          onClick={() => onNavigate('Clients')}
        />
      </section>

      {/* Secondary Operational & Financial Metrics */}
      <section className="ff-stats-grid">
        <StatCard
          label="Outstanding Dues"
          value={currency.format(dashboardData.outstandingDues)}
          description="Remaining on active & pending plans"
          icon={<PaymentsIcon size={18} />}
          tone="amber"
          onClick={() => onNavigate('Payments')}
        />

        <StatCard
          label="Completed Payments"
          value={summary?.completedPayments ?? 0}
          description="Total settled transactions"
          icon={<PaymentsIcon size={18} />}
          tone="blue"
          onClick={() => onNavigate('Payments')}
        />

        <StatCard
          label="New Leads"
          value={summary?.newLeads ?? 0}
          description="Enquiries awaiting follow-up"
          icon={<LeadsIcon size={18} />}
          tone="purple"
          onClick={() => onNavigate('Leads')}
        />

        <StatCard
          label="Yoga Sessions Today"
          value={summary?.todayYogaSessions ?? 0}
          description="Scheduled classes for today"
          icon={<YogaIcon size={18} />}
          tone="blue"
          onClick={() => onNavigate('Yoga Classes')}
        />
      </section>

      {/* Visual Analytics Row (Real data from Payments, Memberships & Leads) */}
      <section className="ff-grid-asymmetric">
        <Card
          title="Payment Collections"
          subtitle="Completed payment totals grouped by payment date"
          action={
            <button
              type="button"
              className="ff-link-btn"
              onClick={() => onNavigate('Reports')}
            >
              Open Reports
              <ArrowRightIcon size={14} />
            </button>
          }
        >
          <VerticalBarChart
            data={dashboardData.paymentSeries}
            primaryLabel="Collected (INR)"
            valueFormatter={(v) => currency.format(v)}
          />
        </Card>

        <Card
          title="Studio Pipeline"
          subtitle="Active & pending memberships alongside lead conversions"
          action={
            <button
              type="button"
              className="ff-link-btn"
              onClick={() => onNavigate('Memberships')}
            >
              Manage
              <ArrowRightIcon size={14} />
            </button>
          }
        >
          <RadialBreakdownChart
            segments={dashboardData.breakdownSegments}
            centerValue={dashboardData.breakdownTotal}
            centerLabel="Tracked items"
          />
        </Card>
      </section>

      {/* Recent Clients & Recent Leads */}
      <section className="ff-grid-2">
        <Card
          title="Recent Clients"
          subtitle="Latest registered studio members"
          action={
            <button
              type="button"
              className="ff-link-btn"
              onClick={() => onNavigate('Clients')}
            >
              View All
              <ArrowRightIcon size={14} />
            </button>
          }
        >
          {dashboardData.recentClients.length === 0 ? (
            <EmptyState
              icon={<ClientsIcon size={20} />}
              title="No clients yet"
              description="Registered studio members will appear here."
            />
          ) : (
            <div className="ff-list">
              {dashboardData.recentClients.map((client) => (
                <div className="ff-list-row" key={client.id}>
                  <div className="ff-avatar-badge">
                    {(client.fullName || 'C').charAt(0).toUpperCase()}
                  </div>
                  <div className="ff-list-main">
                    <strong>{client.fullName}</strong>
                    <span>{client.email}</span>
                  </div>
                  <div className="ff-list-right">
                    <StatusBadge status={client.status || 'UNKNOWN'} />
                    <small>{formatDate(client.createdAt)}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card
          title="Recent Leads"
          subtitle="Latest website enquiries and staff assignments"
          action={
            <button
              type="button"
              className="ff-link-btn"
              onClick={() => onNavigate('Leads')}
            >
              View All
              <ArrowRightIcon size={14} />
            </button>
          }
        >
          {dashboardData.recentLeads.length === 0 ? (
            <EmptyState
              icon={<LeadsIcon size={20} />}
              title="No leads yet"
              description="Incoming website enquiries will appear here."
            />
          ) : (
            <div className="ff-list">
              {dashboardData.recentLeads.map((lead) => (
                <div className="ff-list-row" key={lead.id}>
                  <div className="ff-avatar-badge tone-purple">
                    {(lead.fullName || 'L').charAt(0).toUpperCase()}
                  </div>
                  <div className="ff-list-main">
                    <strong>{lead.fullName}</strong>
                    <span>
                      {lead.phone || 'No phone'} · {lead.interestedIn || 'Not specified'}
                    </span>
                    <span>Staff: {lead.assignedStaffName || 'Unassigned'}</span>
                  </div>
                  <div className="ff-list-right">
                    <StatusBadge status={lead.status || 'NEW'} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>

      {/* Upcoming Yoga Classes & Quick Actions */}
      <section className="ff-grid-2">
        <Card
          title="Upcoming Yoga Classes"
          subtitle="Next scheduled studio sessions"
          action={
            <button
              type="button"
              className="ff-link-btn"
              onClick={() => onNavigate('Yoga Classes')}
            >
              View All
              <ArrowRightIcon size={14} />
            </button>
          }
        >
          {dashboardData.upcomingSessions.length === 0 ? (
            <EmptyState
              icon={<YogaIcon size={20} />}
              title="No upcoming scheduled classes"
              description="Schedule a yoga session from Yoga Classes."
              action={
                <button
                  type="button"
                  className="ff-btn ff-btn-soft ff-btn-sm"
                  onClick={() => onNavigate('Yoga Classes')}
                >
                  Schedule Session
                </button>
              }
            />
          ) : (
            <div className="ff-list">
              {dashboardData.upcomingSessions.map((session) => (
                <div className="ff-list-row" key={session.id}>
                  <div className="ff-avatar-badge tone-green">
                    <YogaIcon size={17} />
                  </div>
                  <div className="ff-list-main">
                    <strong>{session.batchName}</strong>
                    <span>Instructor: {session.instructorName || 'Not assigned'}</span>
                  </div>
                  <div className="ff-list-right">
                    <strong>{formatDate(`${session.sessionDate}T00:00:00`)}</strong>
                    <small>{formatTime(session.startAt)}</small>
                  </div>
                  <button
                    type="button"
                    className="ff-btn ff-btn-ghost ff-btn-sm"
                    onClick={() => onNavigate('Yoga Classes')}
                  >
                    Manage
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Quick Actions" subtitle="Jump straight to frequent studio operations">
          <div className="ff-quick-grid">
            {quickActions.map((action) => {
              const Icon = action.icon
              return (
                <button
                  type="button"
                  key={action.page}
                  className="ff-quick-btn"
                  onClick={() => onNavigate(action.page)}
                >
                  <span className="ff-stat-icon tone-blue" style={{ width: '34px', height: '34px' }}>
                    <Icon size={16} />
                  </span>
                  <strong>{action.label}</strong>
                  <ArrowRightIcon size={15} />
                </button>
              )
            })}
          </div>
        </Card>
      </section>

      {/* Memberships Expiring Soon */}
      <Card
        title="Memberships Expiring Soon"
        subtitle="Active memberships ending within the next 30 days"
        action={
          <button
            type="button"
            className="ff-link-btn"
            onClick={() => onNavigate('Memberships')}
          >
            View All
            <ArrowRightIcon size={14} />
          </button>
        }
      >
        {dashboardData.expiringMemberships.length === 0 ? (
          <EmptyState
            icon={<MembershipsIcon size={20} />}
            title="No memberships expiring soon"
            description="No active memberships are ending in the next 30 days."
          />
        ) : (
          <div className="ff-list">
            {dashboardData.expiringMemberships.map((membership) => (
              <div className="ff-list-row" key={membership.id}>
                <div className="ff-avatar-badge tone-amber">
                  <MembershipsIcon size={17} />
                </div>
                <div className="ff-list-main">
                  <strong>{membership.clientName}</strong>
                  <span>{membership.planName}</span>
                </div>
                <div className="ff-list-right">
                  <strong>{formatDate(`${membership.endDate}T00:00:00`)}</strong>
                  <small>Expiry date</small>
                </div>
                <button
                  type="button"
                  className="ff-btn ff-btn-soft ff-btn-sm"
                  onClick={() => onNavigate('Memberships')}
                >
                  Renew
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

export default DashboardPage
