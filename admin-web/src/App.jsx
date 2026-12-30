import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getCurrentUser, getDashboardSummary } from './services/api'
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
import {
  ArrowRightIcon,
  AttendanceIcon,
  ClientsIcon,
  CloseIcon,
  DashboardIcon,
  LeadsIcon,
  LogoutIcon,
  MembershipsIcon,
  MenuIcon,
  NotificationsIcon,
  PaymentsIcon,
  ReportsIcon,
  SearchIcon,
  StaffIcon,
  TrainingIcon,
  YogaIcon,
} from './components/Icons'
import {
  AlertBanner,
  Drawer,
  LoadingState,
  SearchInput,
  StatusBadge,
  ToastContainer,
} from './components/UI'
import './App.css'

const SESSION_STORAGE_KEY = 'ff_crm_session_v1'

const navigationGroups = [
  {
    heading: 'Overview',
    items: [
      { name: 'Dashboard', path: '/dashboard', icon: DashboardIcon, description: 'Studio overview and activity' },
    ],
  },
  {
    heading: 'Management',
    items: [
      { name: 'Clients', path: '/clients', icon: ClientsIcon, description: 'Manage your studio clients' },
      { name: 'Leads', path: '/leads', icon: LeadsIcon, description: 'Manage enquiries and follow-ups' },
      { name: 'Staff', path: '/staff', icon: StaffIcon, description: 'Manage your studio team', ownerOnly: true },
      { name: 'Memberships', path: '/memberships', icon: MembershipsIcon, description: 'Plans and memberships' },
    ],
  },
  {
    heading: 'Operations',
    items: [
      { name: 'Attendance', path: '/attendance', icon: AttendanceIcon, description: 'Client check-ins and visits' },
      { name: 'Yoga Classes', path: '/yoga-classes', icon: YogaIcon, description: 'Batches and yoga sessions' },
      { name: 'Personal Training', path: '/personal-training', icon: TrainingIcon, description: 'Personal training bookings' },
      { name: 'Payments', path: '/payments', icon: PaymentsIcon, description: 'Payments and outstanding dues' },
    ],
  },
  {
    heading: 'Insights',
    items: [
      { name: 'Reports', path: '/reports', icon: ReportsIcon, description: 'Studio performance and reports' },
      { name: 'Notifications', path: '/notifications', icon: NotificationsIcon, description: 'Announcements and messages' },
    ],
  },
]

const allNavItems = navigationGroups.flatMap((group) =>
  group.items.map((item) => ({ ...item, group: group.heading }))
)

const PATH_TO_PAGE = Object.fromEntries(
  allNavItems.map((item) => [item.path, item.name])
)

const PAGE_TO_PATH = Object.fromEntries(
  allNavItems.map((item) => [item.name, item.path])
)

function getPageFromLocation(pathname) {
  const normalized = (pathname || '/').replace(/\/+$/, '') || '/'
  if (normalized === '/') return 'Dashboard'
  return PATH_TO_PAGE[normalized] || 'Dashboard'
}

const pageDescriptions = {
  Dashboard: 'Your studio performance and daily operations at a glance',
  Clients: 'Manage registered members, profiles, and account status',
  Leads: 'Track website enquiries, follow-ups, and staff assignments',
  Staff: 'Manage your studio trainers, staff, and email invitations',
  Memberships: 'Configure membership plans and track active subscriptions',
  Attendance: 'Monitor live studio check-ins and attendance history',
  'Yoga Classes': 'Manage yoga batches, scheduled sessions, and bookings',
  'Personal Training': 'Schedule 1-on-1 training sessions and track completion',
  Payments: 'Record collections, track dues, and authorize partial payments',
  Reports: 'Analyze revenue, attendance, classes, and membership metrics',
  Notifications: 'Send announcements and review delivery history',
}

function readStoredCredentials() {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed?.email && parsed?.password) {
      return parsed
    }
  } catch {
    // Ignore storage read errors.
  }
  return null
}

function App() {
  const isActivationPage = window.location.pathname === '/activate'

  const [credentials, setCredentials] = useState(() => readStoredCredentials())
  const [currentUser, setCurrentUser] = useState(null)
  const [restoringSession, setRestoringSession] = useState(() =>
    Boolean(readStoredCredentials())
  )
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [activePage, setActivePage] = useState(() =>
    getPageFromLocation(window.location.pathname)
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [quickJumpOpen, setQuickJumpOpen] = useState(false)
  const [quickQuery, setQuickQuery] = useState('')
  const [profileOpen, setProfileOpen] = useState(false)
  const [toasts, setToasts] = useState([])

  const quickSearchRef = useRef(null)

  const addToast = useCallback((message, type = 'success', title = '') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev, { id, message, type, title }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 4200)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  // Restore persisted session on refresh & validate against /api/auth/me
  useEffect(() => {
    if (isActivationPage) return undefined
    const stored = readStoredCredentials()
    if (!stored) return undefined

    let active = true
    getCurrentUser(stored)
      .then((user) => {
        if (!active) return
        if (user?.role === 'CLIENT') {
          window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
          setCredentials(null)
          setCurrentUser(null)
          setError('Client accounts cannot access the Studio Management CRM.')
          return
        }
        setCurrentUser(user)
        setCredentials(stored)
      })
      .catch(() => {
        if (!active) return
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
        setCredentials(null)
        setCurrentUser(null)
      })
      .finally(() => {
        if (active) setRestoringSession(false)
      })

    return () => {
      active = false
    }
  }, [isActivationPage])

  // Sync browser Back/Forward navigation
  useEffect(() => {
    function handlePopState() {
      if (window.location.pathname === '/activate') return
      setActivePage(getPageFromLocation(window.location.pathname))
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    function handleGlobalKeyDown(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        if (!currentUser || !credentials) return
        event.preventDefault()
        setQuickJumpOpen((prev) => !prev)
      } else if (event.key === 'Escape' && quickJumpOpen) {
        setQuickJumpOpen(false)
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [currentUser, credentials, quickJumpOpen])

  useEffect(() => {
    if (!quickJumpOpen) return undefined
    function handleOutside(event) {
      if (quickSearchRef.current && !quickSearchRef.current.contains(event.target)) {
        setQuickJumpOpen(false)
      }
    }
    window.addEventListener('mousedown', handleOutside)
    return () => window.removeEventListener('mousedown', handleOutside)
  }, [quickJumpOpen])

  const isOwner = currentUser?.role === 'OWNER'

  const visibleNavGroups = useMemo(() => {
    return navigationGroups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) => !item.ownerOnly || isOwner || !currentUser
        ),
      }))
      .filter((group) => group.items.length > 0)
  }, [isOwner, currentUser])

  const visibleNavItems = useMemo(
    () =>
      visibleNavGroups.flatMap((group) =>
        group.items.map((item) => ({ ...item, group: group.heading }))
      ),
    [visibleNavGroups]
  )

  const filteredNavItems = useMemo(() => {
    const term = quickQuery.trim().toLowerCase()
    if (!term) return visibleNavItems
    return visibleNavItems.filter(
      (item) =>
        item.name.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term) ||
        item.group.toLowerCase().includes(term)
    )
  }, [quickQuery, visibleNavItems])

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    const loginCredentials = {
      email: email.trim(),
      password,
    }

    try {
      const [user] = await Promise.all([
        getCurrentUser(loginCredentials),
        getDashboardSummary(loginCredentials),
      ])

      if (user?.role === 'CLIENT') {
        throw new Error('Client accounts cannot access the Studio Management CRM.')
      }

      window.sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify(loginCredentials)
      )
      setCurrentUser(user)
      setCredentials(loginCredentials)
      setPassword('')

      const targetPage = getPageFromLocation(window.location.pathname)
      setActivePage(targetPage)
    } catch (err) {
      setError(err.message || 'Unable to log in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleLogout() {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
    setCredentials(null)
    setCurrentUser(null)
    setEmail('')
    setPassword('')
    setActivePage('Dashboard')
    window.history.replaceState({}, '', '/dashboard')
    setSidebarOpen(false)
    setProfileOpen(false)
    setQuickJumpOpen(false)
    setError('')
  }

  function navigateTo(page) {
    const nextPath = PAGE_TO_PATH[page] || '/dashboard'
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath)
    }
    setActivePage(page)
    setSidebarOpen(false)
    setQuickJumpOpen(false)
    setQuickQuery('')
  }

  if (isActivationPage) {
    return <ActivationPage />
  }

  if (restoringSession) {
    return (
      <div className="ff-auth-page">
        <div className="ff-auth-card">
          <LoadingState message="Restoring your studio session..." rows={2} />
        </div>
      </div>
    )
  }

  if (!credentials) {
    return (
      <div className="ff-auth-page">
        <div className="ff-auth-card">
          <div className="ff-auth-brand">
            <div className="ff-brand-mark">FF</div>
            <div className="ff-brand-copy">
              <h2>FITNESS FREAK</h2>
              <span>Studio Management</span>
            </div>
          </div>

          <h1>Welcome back</h1>
          <p className="ff-auth-subtitle">
            Sign in with your studio account to access members, classes, attendance, and billing.
          </p>

          <form className="ff-auth-form" onSubmit={handleLogin}>
            <div className="ff-field">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                className="ff-input"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@fitnessfreak.com"
                autoComplete="username"
                required
              />
            </div>

            <div className="ff-field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                className="ff-input"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </div>

            {error && <AlertBanner type="error" message={error} />}

            <button
              className="ff-btn ff-btn-primary"
              type="submit"
              disabled={loading}
              style={{ width: '100%', minHeight: '44px', marginTop: '4px' }}
            >
              {loading ? 'Signing in...' : 'Sign In'}
              {!loading && <ArrowRightIcon size={16} />}
            </button>
          </form>

          <p className="ff-auth-footer">
            <span className="ff-auth-footer-dot" aria-hidden="true" />
            Authorized studio staff and owners only
          </p>
        </div>
      </div>
    )
  }

  const currentDescription =
    pageDescriptions[activePage] || 'Studio management workspace'
  const displayName = currentUser?.fullName || 'Studio Account'
  const displayRole = currentUser?.role || 'STAFF'
  const userInitial = (displayName || credentials.email).charAt(0).toUpperCase()

  return (
    <div className="ff-shell">
      <button
        type="button"
        className={`ff-sidebar-backdrop ${sidebarOpen ? 'is-open' : ''}`}
        aria-label="Close navigation"
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`ff-sidebar ${sidebarOpen ? 'is-open' : ''}`} aria-label="Primary navigation">
        <div className="ff-brand">
          <div className="ff-brand-mark">FF</div>
          <div className="ff-brand-copy">
            <h2>Fitness Freak</h2>
            <span>Studio CRM</span>
          </div>
          <button
            type="button"
            className="ff-icon-btn ff-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <nav className="ff-nav">
          {visibleNavGroups.map((group) => (
            <div className="ff-nav-group" key={group.heading}>
              <div className="ff-nav-heading">{group.heading}</div>
              {group.items.map((item) => {
                const Icon = item.icon
                const isActive = activePage === item.name
                return (
                  <button
                    key={item.name}
                    type="button"
                    title={item.description}
                    className={`ff-nav-item ${isActive ? 'is-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => navigateTo(item.name)}
                  >
                    <span className="ff-nav-icon">
                      <Icon size={17} />
                    </span>
                    <span className="ff-nav-label">{item.name}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="ff-sidebar-footer">
          <div className="ff-sidebar-studio-card">
            <div className="ff-sidebar-studio-pill">
              <span />
              {displayRole} Session
            </div>
            <strong>{displayName}</strong>
            <p>{credentials.email}</p>
          </div>

          <button
            type="button"
            className="ff-logout-btn"
            onClick={handleLogout}
          >
            <LogoutIcon size={15} />
            Log Out
          </button>
        </div>
      </aside>

      <main className="ff-main">
        <header className="ff-topbar">
          <div className="ff-topbar-left">
            <button
              type="button"
              className="ff-icon-btn ff-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <MenuIcon size={18} />
            </button>

            <div className="ff-topbar-title-group">
              <div className="ff-breadcrumb">
                <span>Workspace</span>
                <span>/</span>
                <span>{activePage}</span>
              </div>
              <h1>{activePage}</h1>
              <p className="ff-topbar-desc">{currentDescription}</p>
            </div>
          </div>

          <div className="ff-topbar-right">
            <div className="ff-topbar-search-wrap" ref={quickSearchRef}>
              <button
                type="button"
                className="ff-icon-btn"
                onClick={() => setQuickJumpOpen((prev) => !prev)}
                aria-label="Quick navigation search"
                title="Jump to page (Ctrl/Cmd + K)"
              >
                <SearchIcon size={17} />
              </button>

              {quickJumpOpen && (
                <div className="ff-topbar-search-popover">
                  <SearchInput
                    value={quickQuery}
                    onChange={setQuickQuery}
                    placeholder="Jump to module..."
                    ariaLabel="Jump to module"
                    autoFocus
                  />
                  <div className="ff-topbar-search-list">
                    {filteredNavItems.length === 0 ? (
                      <div className="ff-chart-empty" style={{ padding: '16px 8px' }}>
                        No matching pages.
                      </div>
                    ) : (
                      filteredNavItems.map((item) => (
                        <button
                          key={item.name}
                          type="button"
                          className="ff-topbar-search-item"
                          onClick={() => navigateTo(item.name)}
                        >
                          <span>{item.name}</span>
                          <small>{item.group}</small>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="ff-topbar-search-hint">
                    <span>Quick module switcher</span>
                    <kbd className="ff-kbd">Ctrl / ⌘ + K</kbd>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="ff-icon-btn"
              onClick={() => navigateTo('Notifications')}
              aria-label="Open notifications"
              title="Notifications"
            >
              <NotificationsIcon size={17} />
            </button>

            <button
              type="button"
              className="ff-user-chip"
              onClick={() => setProfileOpen(true)}
              aria-label="Open account details"
            >
              <span className="ff-user-avatar">{userInitial}</span>
              <span className="ff-user-meta">
                <strong>{displayName}</strong>
                <span title={credentials.email}>
                  {displayRole} · {credentials.email}
                </span>
              </span>
            </button>
          </div>
        </header>

        <div className="ff-content" key={activePage}>
          {activePage === 'Dashboard' && (
            <DashboardPage
              credentials={credentials}
              onNavigate={navigateTo}
            />
          )}
          {activePage === 'Clients' && (
            <ClientsPage
              credentials={credentials}
              currentUser={currentUser}
              onToast={addToast}
            />
          )}
          {activePage === 'Leads' && (
            <LeadsPage
              credentials={credentials}
              currentUser={currentUser}
              onToast={addToast}
            />
          )}
          {activePage === 'Staff' && (
            isOwner || !currentUser ? (
              <StaffPage credentials={credentials} onToast={addToast} />
            ) : (
              <AlertBanner
                type="error"
                title="Owner Access Required"
                message="Staff management is restricted to the studio owner account."
                action={
                  <button
                    type="button"
                    className="ff-btn ff-btn-secondary ff-btn-sm"
                    onClick={() => navigateTo('Dashboard')}
                  >
                    Back to Dashboard
                  </button>
                }
              />
            )
          )}
          {activePage === 'Memberships' && (
            <MembershipsPage
              credentials={credentials}
              currentUser={currentUser}
              onToast={addToast}
            />
          )}
          {activePage === 'Payments' && (
            <PaymentsPage
              credentials={credentials}
              currentUser={currentUser}
              onToast={addToast}
            />
          )}
          {activePage === 'Attendance' && (
            <AttendancePage credentials={credentials} onToast={addToast} />
          )}
          {activePage === 'Yoga Classes' && (
            <YogaPage
              credentials={credentials}
              currentUser={currentUser}
              onToast={addToast}
            />
          )}
          {activePage === 'Personal Training' && (
            <PersonalTrainingPage credentials={credentials} onToast={addToast} />
          )}
          {activePage === 'Reports' && (
            <ReportsPage credentials={credentials} />
          )}
          {activePage === 'Notifications' && (
            <NotificationsPage credentials={credentials} onToast={addToast} />
          )}
        </div>

        <footer className="ff-footer">
          <span>© 2026 Fitness Freak. All rights reserved.</span>
          <span>Gym & Yoga Studio Management CRM</span>
        </footer>
      </main>

      <Drawer
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        eyebrow="ACCOUNT & WORKSPACE"
        title="Studio Profile"
        subtitle="Signed-in session and workspace navigation"
        footer={
          <button
            type="button"
            className="ff-btn ff-btn-danger-outline"
            onClick={handleLogout}
          >
            <LogoutIcon size={15} />
            Log Out
          </button>
        }
      >
        <div className="ff-list-row" style={{ paddingTop: 0 }}>
          <div className="ff-avatar-badge" style={{ width: '48px', height: '48px', fontSize: '18px' }}>
            {userInitial}
          </div>
          <div className="ff-list-main">
            <strong>{displayName}</strong>
            <span>{credentials.email}</span>
          </div>
          <StatusBadge status="ACTIVE" label={displayRole} />
        </div>

        <div className="ff-detail-grid">
          <div className="ff-detail-item">
            <span>Role</span>
            <strong>{displayRole}</strong>
          </div>
          <div className="ff-detail-item">
            <span>Account Status</span>
            <strong>{currentUser?.status || 'ACTIVE'}</strong>
          </div>
          <div className="ff-detail-item span-full">
            <span>Signed-in Email</span>
            <strong>{credentials.email}</strong>
          </div>
          <div className="ff-detail-item span-full">
            <span>Current Route</span>
            <strong>{PAGE_TO_PATH[activePage] || '/dashboard'}</strong>
          </div>
        </div>

        <div className="ff-card" style={{ boxShadow: 'none' }}>
          <div className="ff-card-header" style={{ padding: '14px 16px' }}>
            <div className="ff-card-heading">
              <h3>Quick Module Switch</h3>
              <p>Jump directly to any workspace section</p>
            </div>
          </div>
          <div className="ff-card-body" style={{ padding: '12px 16px' }}>
            <div className="ff-quick-grid">
              {visibleNavItems.slice(0, 6).map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.name}
                    type="button"
                    className="ff-quick-btn"
                    onClick={() => {
                      setProfileOpen(false)
                      navigateTo(item.name)
                    }}
                  >
                    <span className="ff-stat-icon tone-blue" style={{ width: '30px', height: '30px' }}>
                      <Icon size={15} />
                    </span>
                    <strong>{item.name}</strong>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </Drawer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}

export default App
