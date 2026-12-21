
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

function DashboardStat({ label, value, description, icon, color }) {
  return (
    <div className="ff-dash-stat">
      <div className={`ff-dash-stat-icon ${color}`}>{icon}</div>
      <div className="ff-dash-stat-info">
        <span>{label}</span>
        <strong>{value ?? 0}</strong>
        <small>{description}</small>
      </div>
    </div>
  )
}

function FinancialCard({ label, value, description, icon, color }) {
  return (
    <div className={`ff-dash-financial ${color}`}>
      <div className="ff-dash-financial-top">
        <span>{label}</span>
        <div>{icon}</div>
      </div>
      <strong>{value}</strong>
      <small>{description}</small>
    </div>
  )
}

function Panel({ title, subtitle, action, onAction, children, className = '' }) {
  return (
    <section className={`ff-dash-panel ${className}`}>
      <div className="ff-dash-panel-heading">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        {action && (
          <button type="button" onClick={onAction}>
            {action} →
          </button>
        )}
      </div>
      {children}
    </section>
  )
}

function EmptyState({ children }) {
  return <div className="ff-dash-empty">{children}</div>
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

    setSummary(
      summaryResult.status === 'fulfilled' ? summaryResult.value : null
    )
    setClients(
      clientsResult.status === 'fulfilled'
        ? getArray(clientsResult.value)
        : []
    )
    setPayments(
      paymentsResult.status === 'fulfilled'
        ? getArray(paymentsResult.value)
        : []
    )
    setSessions(
      sessionsResult.status === 'fulfilled'
        ? getArray(sessionsResult.value)
        : []
    )

    setMemberships([
      ...(activeMembershipsResult.status === 'fulfilled'
        ? getArray(activeMembershipsResult.value)
        : []),
      ...(pendingMembershipsResult.status === 'fulfilled'
        ? getArray(pendingMembershipsResult.value)
        : []),
    ])

    setLeads(
      leadsResult.status === 'fulfilled'
        ? getArray(leadsResult.value)
        : []
    )

    const failures = requests.filter((item) => item.status === 'rejected')

    if (failures.length === requests.length) {
      setError('Unable to load dashboard data. Please try again.')
    } else if (failures.length > 0) {
      setError('Some dashboard information could not be loaded. Other available information is displayed.')
    }

    setLoading(false)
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

  const quickActions = [
    { label: 'Manage Clients', icon: '♙', page: 'Clients' },
    { label: 'Mark Attendance', icon: '◷', page: 'Attendance' },
    { label: 'Record Payment', icon: '₹', page: 'Payments' },
    { label: 'Manage Yoga Classes', icon: '◉', page: 'Yoga Classes' },
  ]

  if (loading) {
    return (
      <div className="ff-dashboard">
        <style>{dashboardStyles}</style>
        <div className="ff-dash-loading">
          <span className="ff-dash-spinner" />
          Loading studio dashboard...
        </div>
      </div>
    )
  }

  return (
    <div className="ff-dashboard">
      <style>{dashboardStyles}</style>

      <section className="ff-dash-welcome">
        <div>
          <span className="ff-dash-eyebrow">STUDIO OVERVIEW</span>
          <h2>Welcome back!</h2>
          <p>Here's what's happening at your fitness studio today.</p>
          <div className="ff-dash-today">
            <span>◷</span>
            {formatDate(`${today}T00:00:00`)}
          </div>
        </div>

        <button
          type="button"
          className="ff-dash-refresh"
          onClick={loadDashboard}
          disabled={loading}
        >
          ↻ Refresh Dashboard
        </button>
      </section>

      {error && (
        <div className="ff-dash-alert">
          <span>!</span>
          {error}
          {error.startsWith('Unable') && (
            <button type="button" onClick={loadDashboard}>
              Try Again
            </button>
          )}
        </div>
      )}

      <section className="ff-dash-stats">
        {stats.map((stat) => (
          <DashboardStat key={stat.label} {...stat} />
        ))}
      </section>

      <section className="ff-dash-financial-grid">
        <FinancialCard
          label="Revenue Collected"
          value={currency.format(dashboardData.revenue)}
          description="From completed payments"
          icon="₹"
          color="revenue"
        />

        <FinancialCard
          label="Outstanding Membership Dues"
          value={currency.format(dashboardData.outstandingDues)}
          description="Remaining amounts on active and pending memberships"
          icon="◷"
          color="dues"
        />

        <FinancialCard
          label="New Leads"
          value={summary?.newLeads ?? 0}
          description="Leads awaiting follow-up"
          icon="♙"
          color="leads"
        />

        <FinancialCard
          label="Yoga Sessions Today"
          value={summary?.todayYogaSessions ?? 0}
          description="Scheduled sessions today"
          icon="◉"
          color="classes"
        />
      </section>

      <section className="ff-dash-grid">
        <Panel
          title="Recent Clients"
          subtitle="Latest registered members"
          action="View All"
          onAction={() => onNavigate('Clients')}
        >
          {dashboardData.recentClients.length === 0 ? (
            <EmptyState>No clients found.</EmptyState>
          ) : (
            <div className="ff-dash-list">
              {dashboardData.recentClients.map((client) => (
                <div className="ff-dash-list-item" key={client.id}>
                  <div className="ff-dash-avatar">
                    {(client.fullName || 'C').charAt(0).toUpperCase()}
                  </div>

                  <div className="ff-dash-list-details">
                    <strong>{client.fullName}</strong>
                    <span>{client.email}</span>
                  </div>

                  <div className="ff-dash-list-right">
                    <span className={`ff-dash-status ${String(client.status || '').toLowerCase()}`}>
                      {client.status || 'UNKNOWN'}
                    </span>
                    <small>{formatDate(client.createdAt)}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Recent Leads"
          subtitle="Latest enquiries and their assignments"
          action="View All"
          onAction={() => onNavigate('Leads')}
        >
          {dashboardData.recentLeads.length === 0 ? (
            <EmptyState>No leads found.</EmptyState>
          ) : (
            <div className="ff-dash-list">
              {dashboardData.recentLeads.map((lead) => (
                <div className="ff-dash-list-item" key={lead.id}>
                  <div className="ff-dash-avatar lead">
                    {(lead.fullName || 'L').charAt(0).toUpperCase()}
                  </div>

                  <div className="ff-dash-list-details">
                    <strong>{lead.fullName}</strong>
                    <span>{lead.phone || 'No phone number'}</span>
                    <span>
                      Interested in: {lead.interestedIn || 'Not specified'}
                    </span>
                    <span>
                      Staff: {lead.assignedStaffName || 'Unassigned'}
                    </span>
                  </div>

                  <div className="ff-dash-list-right">
                    <span className={`ff-dash-status ${String(lead.status || '').toLowerCase()}`}>
                      {lead.status || 'NEW'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </section>

      <section className="ff-dash-grid">
        <Panel
          title="Upcoming Yoga Classes"
          subtitle="Next scheduled sessions"
          action="View All"
          onAction={() => onNavigate('Yoga Classes')}
        >
          {dashboardData.upcomingSessions.length === 0 ? (
            <EmptyState>No upcoming scheduled classes.</EmptyState>
          ) : (
            <div className="ff-dash-list">
              {dashboardData.upcomingSessions.map((session) => (
                <div className="ff-dash-list-item" key={session.id}>
                  <div className="ff-dash-avatar yoga">◉</div>

                  <div className="ff-dash-list-details">
                    <strong>{session.batchName}</strong>
                    <span>
                      Instructor: {session.instructorName || 'Not assigned'}
                    </span>
                  </div>

                  <div className="ff-dash-list-right">
                    <strong>
                      {formatDate(`${session.sessionDate}T00:00:00`)}
                    </strong>
                    <small>{formatTime(session.startAt)}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Quick Actions"
          subtitle="Common studio operations"
          className="ff-dash-quick-panel"
        >
          <div className="ff-dash-quick-actions">
            {quickActions.map((action) => (
              <button
                type="button"
                key={action.page}
                onClick={() => onNavigate(action.page)}
              >
                <span className="ff-dash-quick-icon">{action.icon}</span>
                <strong>{action.label}</strong>
                <span className="ff-dash-quick-arrow">→</span>
              </button>
            ))}
          </div>
        </Panel>
      </section>

      <section className="ff-dash-grid single">
        <Panel
          title="Memberships Expiring Soon"
          subtitle="Active memberships ending within 30 days"
          action="View All"
          onAction={() => onNavigate('Memberships')}
        >
          {dashboardData.expiringMemberships.length === 0 ? (
            <EmptyState>
              No memberships expiring in the next 30 days.
            </EmptyState>
          ) : (
            <div className="ff-dash-list">
              {dashboardData.expiringMemberships.map((membership) => (
                <div className="ff-dash-list-item" key={membership.id}>
                  <div className="ff-dash-avatar membership">◇</div>

                  <div className="ff-dash-list-details">
                    <strong>{membership.clientName}</strong>
                    <span>{membership.planName}</span>
                  </div>

                  <div className="ff-dash-list-right">
                    <strong>
                      {formatDate(`${membership.endDate}T00:00:00`)}
                    </strong>
                    <small>Expiry date</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </section>
    </div>
  )
}

const dashboardStyles = `
  .ff-dashboard {
    display: flex;
    flex-direction: column;
    gap: 22px;
    padding-bottom: 30px;
    color: #292a3e;
  }

  .ff-dashboard * {
    box-sizing: border-box;
  }

  .ff-dash-welcome {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    flex-wrap: wrap;
  }

  .ff-dash-eyebrow {
    color: #7057e8;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1.3px;
  }

  .ff-dash-welcome h2 {
    margin: 7px 0 5px;
    color: #292a3e;
    font-size: 26px;
    font-weight: 750;
  }

  .ff-dash-welcome p {
    margin: 0;
    color: #85869a;
    font-size: 13px;
  }

  .ff-dash-today {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-top: 12px;
    color: #77788c;
    font-size: 11px;
    font-weight: 600;
  }

  .ff-dash-today span {
    color: #7057e8;
  }

  .ff-dash-refresh {
    padding: 11px 17px;
    border: 1px solid #e6e3f2;
    border-radius: 9px;
    background: #fff;
    color: #6651d0;
    font-size: 12px;
    font-weight: 650;
    cursor: pointer;
    transition: .2s;
  }

  .ff-dash-refresh:hover {
    background: #f7f5ff;
    border-color: #cfc5ff;
  }

  .ff-dash-refresh:disabled {
    opacity: .6;
    cursor: not-allowed;
  }

  .ff-dash-alert {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    padding: 13px 15px;
    border: 1px solid #f3dfb8;
    border-radius: 10px;
    background: #fff9ed;
    color: #986b26;
    font-size: 12px;
  }

  .ff-dash-alert > span {
    display: grid;
    place-items: center;
    width: 21px;
    height: 21px;
    border-radius: 50%;
    background: #ffedc9;
    font-weight: 800;
  }

  .ff-dash-alert button {
    margin-left: auto;
    padding: 6px 11px;
    border: 1px solid #ead6ae;
    border-radius: 7px;
    background: #fff;
    color: #986b26;
    font-size: 11px;
    cursor: pointer;
  }

  .ff-dash-stats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 14px;
  }

  .ff-dash-stat {
    display: flex;
    align-items: center;
    gap: 13px;
    min-width: 0;
    padding: 19px;
    border: 1px solid #ececf3;
    border-radius: 14px;
    background: #fff;
    box-shadow: 0 3px 12px rgba(30, 30, 60, .025);
    transition: .2s;
  }

  .ff-dash-stat:hover {
    transform: translateY(-2px);
    box-shadow: 0 7px 18px rgba(30, 30, 60, .06);
  }

  .ff-dash-stat-icon {
    display: grid;
    place-items: center;
    width: 43px;
    height: 43px;
    flex-shrink: 0;
    border-radius: 12px;
    font-size: 19px;
    font-weight: 700;
  }

  .ff-dash-stat-icon.purple {
    background: #f0edff;
    color: #7057e8;
  }

  .ff-dash-stat-icon.green {
    background: #e9f8f0;
    color: #199663;
  }

  .ff-dash-stat-icon.orange {
    background: #fff3e5;
    color: #d88a29;
  }

  .ff-dash-stat-icon.blue {
    background: #eaf3ff;
    color: #397bd1;
  }

  .ff-dash-stat-info {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .ff-dash-stat-info span {
    color: #85869a;
    font-size: 11px;
    font-weight: 600;
  }

  .ff-dash-stat-info strong {
    color: #292a3e;
    font-size: 25px;
    line-height: 1.2;
  }

  .ff-dash-stat-info small {
    color: #a0a1b0;
    font-size: 10px;
  }

  .ff-dash-financial-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 14px;
  }

  .ff-dash-financial {
    display: flex;
    flex-direction: column;
    gap: 13px;
    min-width: 0;
    padding: 19px;
    border: 1px solid #ececf3;
    border-radius: 14px;
    background: #fff;
    box-shadow: 0 3px 12px rgba(30, 30, 60, .025);
  }

  .ff-dash-financial-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .ff-dash-financial-top > span {
    color: #77788c;
    font-size: 11px;
    font-weight: 650;
  }

  .ff-dash-financial-top > div {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 9px;
    font-size: 16px;
    font-weight: 750;
  }

  .ff-dash-financial.revenue .ff-dash-financial-top > div {
    color: #188b56;
    background: #eaf8f0;
  }

  .ff-dash-financial.dues .ff-dash-financial-top > div {
    color: #d88a29;
    background: #fff3e5;
  }

  .ff-dash-financial.leads .ff-dash-financial-top > div {
    color: #7057e8;
    background: #f0edff;
  }

  .ff-dash-financial.classes .ff-dash-financial-top > div {
    color: #397bd1;
    background: #eaf3ff;
  }

  .ff-dash-financial > strong {
    color: #292a3e;
    font-size: clamp(20px, 2vw, 25px);
    overflow-wrap: anywhere;
  }

  .ff-dash-financial > small {
    color: #a0a1b0;
    font-size: 10px;
    line-height: 1.5;
  }

  .ff-dash-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    align-items: start;
  }

  .ff-dash-grid.single {
    grid-template-columns: minmax(0, 1fr);
  }

  .ff-dash-panel {
    min-width: 0;
    padding: 21px;
    border: 1px solid #ececf3;
    border-radius: 15px;
    background: #fff;
    box-shadow: 0 3px 12px rgba(30, 30, 60, .025);
  }

  .ff-dash-panel-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 15px;
  }

  .ff-dash-panel-heading h3 {
    margin: 0;
    color: #303146;
    font-size: 15px;
    font-weight: 750;
  }

  .ff-dash-panel-heading p {
    margin: 5px 0 0;
    color: #9697a7;
    font-size: 11px;
  }

  .ff-dash-panel-heading button {
    flex-shrink: 0;
    padding: 6px 0;
    border: none;
    background: none;
    color: #7057e8;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
  }

  .ff-dash-panel-heading button:hover {
    color: #513ac2;
  }

  .ff-dash-list {
    display: flex;
    flex-direction: column;
  }

  .ff-dash-list-item {
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;
    padding: 13px 0;
    border-top: 1px solid #f0f0f5;
  }

  .ff-dash-avatar {
    display: grid;
    place-items: center;
    width: 37px;
    height: 37px;
    flex-shrink: 0;
    border-radius: 11px;
    background: #f0edff;
    color: #7057e8;
    font-size: 13px;
    font-weight: 750;
  }

  .ff-dash-avatar.lead {
    background: #eaf3ff;
    color: #397bd1;
  }

  .ff-dash-avatar.yoga {
    background: #e9f8f0;
    color: #199663;
    font-size: 17px;
  }

  .ff-dash-avatar.membership {
    background: #fff3e5;
    color: #d88a29;
    font-size: 18px;
  }

  .ff-dash-list-details {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    flex: 1;
  }

  .ff-dash-list-details strong {
    color: #414256;
    font-size: 11px;
    overflow-wrap: anywhere;
  }

  .ff-dash-list-details span {
    color: #9293a5;
    font-size: 10px;
    overflow-wrap: anywhere;
  }

  .ff-dash-list-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
    flex-shrink: 0;
    text-align: right;
  }

  .ff-dash-list-right > strong {
    color: #55566b;
    font-size: 10px;
  }

  .ff-dash-list-right small {
    color: #a0a1b0;
    font-size: 9px;
  }

  .ff-dash-status {
    display: inline-flex;
    padding: 5px 8px;
    border-radius: 20px;
    background: #f0f0f5;
    color: #77788c;
    font-size: 9px;
    font-weight: 750;
    white-space: nowrap;
  }

  .ff-dash-status.active,
  .ff-dash-status.converted,
  .ff-dash-status.completed {
    background: #e9f8f0;
    color: #188b56;
  }

  .ff-dash-status.new,
  .ff-dash-status.follow_up {
    background: #eaf3ff;
    color: #397bd1;
  }

  .ff-dash-status.pending,
  .ff-dash-status.contacted {
    background: #fff3e5;
    color: #c1842c;
  }

  .ff-dash-status.inactive,
  .ff-dash-status.lost,
  .ff-dash-status.cancelled {
    background: #fff0f0;
    color: #c34f4f;
  }

  .ff-dash-empty {
    padding: 35px 10px;
    color: #9999a9;
    text-align: center;
    font-size: 12px;
  }

  .ff-dash-quick-actions {
    display: flex;
    flex-direction: column;
    gap: 9px;
  }

  .ff-dash-quick-actions button {
    display: flex;
    align-items: center;
    gap: 11px;
    width: 100%;
    padding: 13px;
    border: 1px solid #ededf3;
    border-radius: 10px;
    background: #fff;
    text-align: left;
    cursor: pointer;
    transition: .2s;
  }

  .ff-dash-quick-actions button:hover {
    border-color: #cfc5ff;
    background: #faf9ff;
  }

  .ff-dash-quick-icon {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    border-radius: 9px;
    background: #f0edff;
    color: #7057e8;
    font-size: 16px;
  }

  .ff-dash-quick-actions button strong {
    flex: 1;
    color: #4b4c60;
    font-size: 11px;
  }

  .ff-dash-quick-arrow {
    color: #9999aa;
    font-size: 15px;
  }

  .ff-dash-loading {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    min-height: 250px;
    border: 1px solid #ececf3;
    border-radius: 14px;
    background: #fff;
    color: #77788c;
    font-size: 13px;
  }

  .ff-dash-spinner {
    width: 21px;
    height: 21px;
    border: 2px solid #e8e3ff;
    border-top-color: #7057e8;
    border-radius: 50%;
    animation: ff-dash-spin .7s linear infinite;
  }

  @keyframes ff-dash-spin {
    to { transform: rotate(360deg); }
  }

  @media (max-width: 1100px) {
    .ff-dash-stats,
    .ff-dash-financial-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 650px) {
    .ff-dash-welcome h2 {
      font-size: 22px;
    }

    .ff-dash-stats,
    .ff-dash-financial-grid,
    .ff-dash-grid {
      grid-template-columns: 1fr;
    }

    .ff-dash-stat {
      padding: 15px;
    }

    .ff-dash-panel {
      padding: 16px;
    }

    .ff-dash-list-item {
      gap: 8px;
    }

    .ff-dash-list-right {
      max-width: 115px;
    }

    .ff-dash-financial {
      padding: 16px;
    }
  }
`

export default DashboardPage
