
import { useState } from 'react'
import { getDashboardSummary } from './services/api'
import ClientsPage from './ClientsPage'
import StaffPage from './StaffPage'
import MembershipsPage from './MembershipsPage'
import PaymentsPage from './PaymentsPage'
import AttendancePage from './AttendancePage'
import YogaPage from './YogaPage'
import PersonalTrainingPage from './PersonalTrainingPage'
import ReportsPage from './ReportsPage'
import ActivationPage from './ActivationPage'
import NotificationsPage from './NotificationsPage'
import './App.css'

const navigation = [
  { name: 'Dashboard', icon: '▦' },
  { name: 'Clients', icon: '♙' },
  { name: 'Staff', icon: '♧' },
  { name: 'Memberships', icon: '◇' },
  { name: 'Attendance', icon: '◷' },
  { name: 'Yoga Classes', icon: '◉' },
  { name: 'Personal Training', icon: '♧' },
  { name: 'Payments', icon: '₹' },
  { name: 'Reports', icon: '▥' },
  { name: 'Notifications', icon: '♧' },
]

function App() {
  const isActivationPage = window.location.pathname === '/activate'

  const [credentials, setCredentials] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [summary, setSummary] = useState(null)
  const [activePage, setActivePage] = useState('Dashboard')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    const loginCredentials = {
      email: email.trim(),
      password,
    }

    try {
      const dashboardData = await getDashboardSummary(loginCredentials)

      setCredentials(loginCredentials)
      setSummary(dashboardData)
      setPassword('')
    } catch (err) {
      setError(err.message || 'Unable to log in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleLogout() {
    setCredentials(null)
    setSummary(null)
    setEmail('')
    setPassword('')
    setActivePage('Dashboard')
    setError('')
  }

  if (isActivationPage) {
    return <ActivationPage />
  }

  if (!credentials) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={handleLogin}>
          <div className="login-brand-logo">F</div>
          <h1>FITNESS FREAK</h1>
          <p className="login-subtitle">Studio Management System</p>

          <h2>Admin Login</h2>
          <p className="login-description">
            Sign in with your owner or staff account.
          </p>

          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email"
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            required
          />

          {error && <div className="login-error">{error}</div>}

          <button className="login-submit" type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

          <p className="login-footer">Authorized staff only</p>
        </form>
      </div>
    )
  }

  const stats = [
    {
      label: 'Total Clients',
      value: summary?.totalClients ?? 0,
      icon: '♙',
      color: 'purple',
      change: 'Registered clients',
    },
    {
      label: 'Active Memberships',
      value: summary?.activeMemberships ?? 0,
      icon: '◇',
      color: 'green',
      change: 'Currently active',
    },
    {
      label: "Today's Attendance",
      value: summary?.todayCheckIns ?? 0,
      icon: '◷',
      color: 'orange',
      change: 'Check-ins today',
    },
    {
      label: 'Completed Payments',
      value: summary?.completedPayments ?? 0,
      icon: '₹',
      color: 'blue',
      change: 'Completed payment records',
    },
  ]

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">F</div>
          <div>
            <h2>FITNESS FREAK</h2>
            <span>STUDIO MANAGEMENT</span>
          </div>
        </div>

        <div className="nav-heading">MENU</div>

        <nav className="navigation">
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${activePage === item.name ? 'active' : ''}`}
              onClick={() => setActivePage(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">
              {credentials.email.charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{credentials.email}</strong>
              <span>Admin account</span>
            </div>
          </div>

          <button className="logout-button" onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">Fitness Freak / {activePage}</div>
            <h1>{activePage}</h1>
          </div>

          <div className="topbar-right">
            <div className="top-avatar">
              {credentials.email.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {activePage === 'Clients' ? (
          <ClientsPage credentials={credentials} />
        ) : activePage === 'Staff' ? (
          <StaffPage credentials={credentials} />
        ) : activePage === 'Memberships' ? (
          <MembershipsPage credentials={credentials} />
        ) : activePage === 'Payments' ? (
          <PaymentsPage credentials={credentials} />
        ) : activePage === 'Attendance' ? (
          <AttendancePage credentials={credentials} />
        ) : activePage === 'Yoga Classes' ? (
          <YogaPage credentials={credentials} />
        ) : activePage === 'Personal Training' ? (
          <PersonalTrainingPage credentials={credentials} />
        ) : activePage === 'Reports' ? (
          <ReportsPage credentials={credentials} />
        ) : activePage === 'Notifications' ? (
          <NotificationsPage credentials={credentials} />
        ) : activePage === 'Dashboard' ? (
          <>
            <section className="welcome-section">
              <div>
                <h2>Welcome back!</h2>
                <p>
                  Here's what's happening at your fitness studio today.
                </p>
              </div>
              <div className="date-label">Studio Overview</div>
            </section>

            <section className="stats-grid">
              {stats.map((stat) => (
                <div className="stat-card" key={stat.label}>
                  <div className={`stat-icon ${stat.color}`}>
                    {stat.icon}
                  </div>
                  <div className="stat-label">{stat.label}</div>
                  <div className="stat-value">{stat.value}</div>
                  <div className="stat-change">{stat.change}</div>
                </div>
              ))}
            </section>

            <section className="dashboard-grid">
              <div className="panel revenue-panel">
                <div className="panel-header">
                  <div>
                    <h3>Studio Overview</h3>
                    <p>Current studio activity</p>
                  </div>
                </div>

                <div className="revenue-total">
                  {summary?.newLeads ?? 0}
                </div>
                <div className="revenue-caption">New leads</div>

                <div className="empty-state">
                  <strong>Yoga Sessions Today</strong>
                  <p>
                    {summary?.todayYogaSessions ?? 0} scheduled sessions
                  </p>
                </div>
              </div>

              <div className="panel attendance-panel">
                <div className="panel-header">
                  <div>
                    <h3>Today's Attendance</h3>
                    <p>Studio check-in overview</p>
                  </div>
                </div>

                <div className="attendance-number">
                  {summary?.todayCheckIns ?? 0}
                </div>
                <p className="attendance-caption">
                  Members checked in today
                </p>

                <div className="attendance-footer">
                  <span>
                    Yoga sessions: {summary?.todayYogaSessions ?? 0}
                  </span>
                  <span>New leads: {summary?.newLeads ?? 0}</span>
                </div>
              </div>
            </section>

            <section className="dashboard-grid bottom-grid">
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h3>Recent Clients</h3>
                    <p>Latest registered members</p>
                  </div>
                  <button
                    className="view-button"
                    onClick={() => setActivePage('Clients')}
                  >
                    View All →
                  </button>
                </div>

                <div className="empty-state">
                  <div className="empty-icon">♙</div>
                  <strong>Client management</strong>
                  <p>View and manage your studio clients.</p>
                  <button onClick={() => setActivePage('Clients')}>
                    Manage Clients
                  </button>
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h3>Upcoming Classes</h3>
                    <p>Your scheduled yoga sessions</p>
                  </div>
                  <button
                    className="view-button"
                    onClick={() => setActivePage('Yoga Classes')}
                  >
                    View All →
                  </button>
                </div>

                <div className="empty-state">
                  <div className="empty-icon">◉</div>
                  <strong>Yoga class management</strong>
                  <p>Manage your scheduled yoga batches.</p>
                  <button onClick={() => setActivePage('Yoga Classes')}>
                    Manage Classes
                  </button>
                </div>
              </div>
            </section>
          </>
        ) : (
          <section className="panel page-placeholder">
            <div className="empty-icon">▦</div>
            <h3>{activePage}</h3>
            <p>
              This module will be developed and connected to the backend
              in the next steps.
            </p>
            <button onClick={() => setActivePage('Dashboard')}>
              Back to Dashboard
            </button>
          </section>
        )}

        <footer className="footer">
          <span>© 2026 Fitness Freak. All rights reserved.</span>
          <span>Studio Management System</span>
        </footer>
      </main>
    </div>
  )
}

export default App
