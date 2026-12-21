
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
import DashboardPage from './DashboardPage'
import LeadsPage from './LeadsPage'
import './App.css'

const navigationGroups = [
  {
    heading: 'OVERVIEW',
    items: [
      { name: 'Dashboard', icon: '▦', description: 'Studio overview and activity' },
    ],
  },
  {
    heading: 'MANAGEMENT',
    items: [
      { name: 'Clients', icon: '♙', description: 'Manage your studio clients' },
      { name: 'Leads', icon: '◇', description: 'Manage enquiries and follow-ups' },
      { name: 'Staff', icon: '♟', description: 'Manage your studio team' },
      { name: 'Memberships', icon: '▤', description: 'Plans and memberships' },
    ],
  },
  {
    heading: 'OPERATIONS',
    items: [
      { name: 'Attendance', icon: '◷', description: 'Client check-ins and visits' },
      { name: 'Yoga Classes', icon: '◉', description: 'Batches and yoga sessions' },
      { name: 'Personal Training', icon: '◎', description: 'Personal training bookings' },
      { name: 'Payments', icon: '₹', description: 'Payments and outstanding dues' },
    ],
  },
  {
    heading: 'INSIGHTS',
    items: [
      { name: 'Reports', icon: '▥', description: 'Studio performance and reports' },
      { name: 'Notifications', icon: '♢', description: 'Announcements and messages' },
    ],
  },
]

const pageDescriptions = {
  Dashboard: 'Your studio at a glance',
  Clients: 'Manage your registered clients',
  Leads: 'Track enquiries and potential clients',
  Staff: 'Manage your studio team',
  Memberships: 'Manage plans and memberships',
  Attendance: 'Track daily studio attendance',
  'Yoga Classes': 'Manage yoga batches and sessions',
  'Personal Training': 'Manage personal training sessions',
  Payments: 'Track payments and outstanding balances',
  Reports: 'Review your studio performance',
  Notifications: 'Manage announcements and notifications',
}

function App() {
  const isActivationPage = window.location.pathname === '/activate'

  const [credentials, setCredentials] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [activePage, setActivePage] = useState('Dashboard')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    const loginCredentials = {
      email: email.trim(),
      password,
    }

    try {
      await getDashboardSummary(loginCredentials)
      setCredentials(loginCredentials)
      setPassword('')
    } catch (err) {
      setError(err.message || 'Unable to log in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleLogout() {
    setCredentials(null)
    setEmail('')
    setPassword('')
    setActivePage('Dashboard')
    setSidebarOpen(false)
    setError('')
  }

  function navigateTo(page) {
    setActivePage(page)
    setSidebarOpen(false)
  }

  if (isActivationPage) {
    return <ActivationPage />
  }

  if (!credentials) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-brand-logo">F</div>

          <div className="login-brand-name">FITNESS FREAK</div>
          <p className="login-subtitle">STUDIO MANAGEMENT SYSTEM</p>

          <div className="login-divider" />

          <h2>Welcome back</h2>
          <p className="login-description">
            Sign in to access your studio dashboard.
          </p>

          <form onSubmit={handleLogin}>
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              autoComplete="username"
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />

            {error && <div className="login-error">{error}</div>}

            <button
              className="login-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
              {!loading && <span>→</span>}
            </button>
          </form>

          <p className="login-footer">
            <span>●</span> Authorized staff only
          </p>
        </div>
      </div>
    )
  }

  const currentDescription =
    pageDescriptions[activePage] || 'Studio management workspace'

  const userInitial = credentials.email.charAt(0).toUpperCase()

  return (
    <div className="app-layout">
      {sidebarOpen && (
        <button
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-logo">F</div>

          <div className="brand-text">
            <h2>FITNESS FREAK</h2>
            <span>STUDIO MANAGEMENT</span>
          </div>

          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            ×
          </button>
        </div>

        <div className="sidebar-workspace">
          <div className="workspace-indicator" />
          <div>
            <strong>Studio Workspace</strong>
            <span>Management Portal</span>
          </div>
        </div>

        <nav className="navigation">
          {navigationGroups.map((group) => (
            <div className="nav-group" key={group.heading}>
              <div className="nav-heading">{group.heading}</div>

              {group.items.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  title={item.description}
                  className={`nav-item ${
                    activePage === item.name ? 'active' : ''
                  }`}
                  onClick={() => navigateTo(item.name)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-label">{item.name}</span>

                  {activePage === item.name && (
                    <span className="nav-active-indicator" />
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">{userInitial}</div>

            <div className="profile-details">
              <strong title={credentials.email}>{credentials.email}</strong>
              <span>Admin account</span>
            </div>
          </div>

          <button
            type="button"
            className="logout-button"
            onClick={handleLogout}
          >
            <span>↪</span>
            Log Out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              ☰
            </button>

            <div className="topbar-title">
              <div className="breadcrumb">
                <span>Workspace</span>
                <span className="breadcrumb-separator">/</span>
                <strong>{activePage}</strong>
              </div>

              <h1>{activePage}</h1>
              <p className="topbar-description">{currentDescription}</p>
            </div>
          </div>

          <div className="topbar-right">
            <div className="topbar-user">
              <div className="top-avatar">{userInitial}</div>

              <div className="topbar-user-details">
                <strong>Admin</strong>
                <span title={credentials.email}>{credentials.email}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="page-content">
          {activePage === 'Dashboard' ? (
            <DashboardPage
              credentials={credentials}
              onNavigate={navigateTo}
            />
          ) : activePage === 'Clients' ? (
            <ClientsPage credentials={credentials} />
          ) : activePage === 'Leads' ? (
            <LeadsPage credentials={credentials} />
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
          ) : (
            <section className="panel page-placeholder">
              <div className="empty-icon">F</div>
              <h3>{activePage}</h3>
              <p>
                This module will be developed and connected to the backend
                in the next steps.
              </p>
              <button onClick={() => navigateTo('Dashboard')}>
                Back to Dashboard
              </button>
            </section>
          )}
        </div>

        <footer className="footer">
          <span>© 2026 Fitness Freak. All rights reserved.</span>
          <span>Studio Management System</span>
        </footer>
      </main>
    </div>
  )
}

export default App
