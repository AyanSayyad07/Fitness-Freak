
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getDashboardSummary,
  getClients,
  getPayments,
  getYogaSessions,
  getMembershipsByStatus,
  getLeads,
} from './services/api'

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

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const results = await Promise.all([
        getDashboardSummary(credentials),
        getClients(credentials),
        getPayments(credentials),
        getYogaSessions(credentials),
        getMembershipsByStatus(credentials, 'ACTIVE'),
        getMembershipsByStatus(credentials, 'PENDING'),
        getLeads(credentials),
      ])

      setSummary(results[0])
      setClients(getArray(results[1]))
      setPayments(getArray(results[2]))
      setSessions(getArray(results[3]))

      setMemberships([
        ...getArray(results[4]),
        ...getArray(results[5]),
      ])

      setLeads(getArray(results[6]))
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }, [credentials])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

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

    // Display the first five leads returned by the Leads API.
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

    return {
      revenue,
      outstandingDues,
      recentClients,
      recentLeads,
      upcomingSessions,
      expiringMemberships,
    }
  }, [clients, payments, sessions, memberships, leads, today])

  const stats = [
    {
      label: 'Total Clients',
      value: summary?.totalClients ?? 0,
      icon: '♙',
      color: 'purple',
      description: 'Registered clients',
    },
    {
      label: 'Active Memberships',
      value: summary?.activeMemberships ?? 0,
      icon: '◇',
      color: 'green',
      description: 'Currently active',
    },
    {
      label: "Today's Attendance",
      value: summary?.todayCheckIns ?? 0,
      icon: '◷',
      color: 'orange',
      description: 'Check-ins today',
    },
    {
      label: 'Completed Payments',
      value: summary?.completedPayments ?? 0,
      icon: '₹',
      color: 'blue',
      description: 'Completed records',
    },
  ]

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="dashboard-loading">
          Loading studio dashboard...
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard-page">
      <section className="dashboard-welcome">
        <div>
          <h2>Welcome back!</h2>
          <p>Here's what's happening at your fitness studio today.</p>
          <span className="dashboard-date">
            {formatDate(`${today}T00:00:00`)}
          </span>
        </div>

        <button
          className="dashboard-refresh"
          onClick={loadDashboard}
          disabled={loading}
        >
          ↻ Refresh Dashboard
        </button>
      </section>

      {error && (
        <div className="dashboard-error">
          <strong>Dashboard could not be loaded.</strong>
          <p>{error}</p>
          <button onClick={loadDashboard}>Try Again</button>
        </div>
      )}

      {!error && (
        <>
          <section className="dashboard-stats">
            {stats.map((stat) => (
              <div className="dashboard-stat-card" key={stat.label}>
                <div className={`dashboard-stat-icon ${stat.color}`}>
                  {stat.icon}
                </div>
                <div>
                  <p>{stat.label}</p>
                  <h3>{stat.value}</h3>
                  <span>{stat.description}</span>
                </div>
              </div>
            ))}
          </section>

          <section className="dashboard-financial-grid">
            <div className="dashboard-financial-card revenue">
              <span>Revenue Collected</span>
              <h2>{currency.format(dashboardData.revenue)}</h2>
              <p>From completed payments</p>
            </div>

            <div className="dashboard-financial-card dues">
              <span>Outstanding Membership Dues</span>
              <h2>{currency.format(dashboardData.outstandingDues)}</h2>
              <p>Remaining amounts on active and pending memberships</p>
            </div>

            <div className="dashboard-financial-card leads">
              <span>New Leads</span>
              <h2>{summary?.newLeads ?? 0}</h2>
              <p>Leads awaiting follow-up</p>
            </div>

            <div className="dashboard-financial-card classes">
              <span>Yoga Sessions Today</span>
              <h2>{summary?.todayYogaSessions ?? 0}</h2>
              <p>Scheduled sessions today</p>
            </div>
          </section>

          {/* Recent Clients and Recent Leads */}
          <section className="dashboard-content-grid">
            <div className="dashboard-panel">
              <div className="dashboard-panel-header">
                <div>
                  <h3>Recent Clients</h3>
                  <p>Latest registered members</p>
                </div>
                <button onClick={() => onNavigate('Clients')}>
                  View All →
                </button>
              </div>

              {dashboardData.recentClients.length === 0 ? (
                <div className="dashboard-empty">
                  No clients found.
                </div>
              ) : (
                <div className="dashboard-list">
                  {dashboardData.recentClients.map((client) => (
                    <div className="dashboard-list-item" key={client.id}>
                      <div className="dashboard-client-avatar">
                        {(client.fullName || 'C').charAt(0).toUpperCase()}
                      </div>

                      <div className="dashboard-list-details">
                        <strong>{client.fullName}</strong>
                        <span>{client.email}</span>
                      </div>

                      <div className="dashboard-list-right">
                        <span className={`dashboard-status ${String(client.status || '').toLowerCase()}`}>
                          {client.status || 'UNKNOWN'}
                        </span>
                        <small>{formatDate(client.createdAt)}</small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="dashboard-panel">
              <div className="dashboard-panel-header">
                <div>
                  <h3>Recent Leads</h3>
                  <p>Latest enquiries and their assignments</p>
                </div>
                <button onClick={() => onNavigate('Leads')}>
                  View All →
                </button>
              </div>

              {dashboardData.recentLeads.length === 0 ? (
                <div className="dashboard-empty">
                  No leads found.
                </div>
              ) : (
                <div className="dashboard-list">
                  {dashboardData.recentLeads.map((lead) => (
                    <div className="dashboard-list-item" key={lead.id}>
                      <div className="dashboard-client-avatar">
                        {(lead.fullName || 'L').charAt(0).toUpperCase()}
                      </div>

                      <div className="dashboard-list-details">
                        <strong>{lead.fullName}</strong>
                        <span>{lead.phone || 'No phone number'}</span>
                        <span>
                          Interested in: {lead.interestedIn || 'Not specified'}
                        </span>
                        <span>
                          Staff: {lead.assignedStaffName || 'Unassigned'}
                        </span>
                      </div>

                      <div className="dashboard-list-right">
                        <span className={`dashboard-status ${String(lead.status || '').toLowerCase()}`}>
                          {lead.status || 'NEW'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Upcoming Yoga Classes */}
          <section className="dashboard-content-grid">
            <div className="dashboard-panel">
              <div className="dashboard-panel-header">
                <div>
                  <h3>Upcoming Yoga Classes</h3>
                  <p>Next scheduled sessions</p>
                </div>
                <button onClick={() => onNavigate('Yoga Classes')}>
                  View All →
                </button>
              </div>

              {dashboardData.upcomingSessions.length === 0 ? (
                <div className="dashboard-empty">
                  No upcoming scheduled classes.
                </div>
              ) : (
                <div className="dashboard-list">
                  {dashboardData.upcomingSessions.map((session) => (
                    <div className="dashboard-list-item" key={session.id}>
                      <div className="dashboard-session-icon">◉</div>

                      <div className="dashboard-list-details">
                        <strong>{session.batchName}</strong>
                        <span>
                          Instructor: {session.instructorName || 'Not assigned'}
                        </span>
                      </div>

                      <div className="dashboard-list-right">
                        <strong>
                          {formatDate(`${session.sessionDate}T00:00:00`)}
                        </strong>
                        <small>{formatTime(session.startAt)}</small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="dashboard-panel dashboard-quick-panel">
              <div className="dashboard-panel-header">
                <div>
                  <h3>Quick Actions</h3>
                  <p>Common studio operations</p>
                </div>
              </div>

              <button onClick={() => onNavigate('Clients')}>
                <span>♙</span>
                Manage Clients
                <span>→</span>
              </button>

              <button onClick={() => onNavigate('Attendance')}>
                <span>◷</span>
                Mark Attendance
                <span>→</span>
              </button>

              <button onClick={() => onNavigate('Payments')}>
                <span>₹</span>
                Record Payment
                <span>→</span>
              </button>

              <button onClick={() => onNavigate('Yoga Classes')}>
                <span>◉</span>
                Manage Yoga Classes
                <span>→</span>
              </button>
            </div>
          </section>

          {/* Memberships Expiring Soon */}
          <section className="dashboard-content-grid">
            <div className="dashboard-panel">
              <div className="dashboard-panel-header">
                <div>
                  <h3>Memberships Expiring Soon</h3>
                  <p>Active memberships ending within 30 days</p>
                </div>
                <button onClick={() => onNavigate('Memberships')}>
                  View All →
                </button>
              </div>

              {dashboardData.expiringMemberships.length === 0 ? (
                <div className="dashboard-empty">
                  No memberships expiring in the next 30 days.
                </div>
              ) : (
                <div className="dashboard-list">
                  {dashboardData.expiringMemberships.map((membership) => (
                    <div className="dashboard-list-item" key={membership.id}>
                      <div className="dashboard-client-avatar">◇</div>

                      <div className="dashboard-list-details">
                        <strong>{membership.clientName}</strong>
                        <span>{membership.planName}</span>
                      </div>

                      <div className="dashboard-list-right">
                        <strong>
                          {formatDate(`${membership.endDate}T00:00:00`)}
                        </strong>
                        <small>Expiry date</small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  )
}

export default DashboardPage
