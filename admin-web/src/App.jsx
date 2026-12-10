
import { useState } from 'react'
import './App.css'

const navigation = [
  { name: 'Dashboard', icon: '▦' },
  { name: 'Clients', icon: '♙' },
  { name: 'Staff', icon: '♧' },
  { name: 'Memberships', icon: '▤' },
  { name: 'Attendance', icon: '◷' },
  { name: 'Yoga Classes', icon: '◉' },
  { name: 'Personal Training', icon: '♧' },
  { name: 'Payments', icon: '₹' },
  { name: 'Reports', icon: '▥' },
  { name: 'Notifications', icon: '♧' },
]

function App() {
  const [activePage, setActivePage] = useState('Dashboard')

  const stats = [
    { label: 'Total Clients', value: '0', icon: '♙', color: 'purple', change: 'Registered clients' },
    { label: 'Active Memberships', value: '0', icon: '▤', color: 'green', change: 'Currently active' },
    { label: "Today's Attendance", value: '0', icon: '◷', color: 'orange', change: 'Check-ins today' },
    { label: 'Monthly Revenue', value: '₹0', icon: '₹', color: 'blue', change: 'This month' },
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
            <div className="avatar">O</div>
            <div>
              <strong>Studio Owner</strong>
              <span>Administrator</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">Fitness Freak / {activePage}</div>
            <h1>{activePage}</h1>
          </div>

          <div className="topbar-right">
            <button className="notification-button" aria-label="Notifications">♧</button>
            <div className="top-avatar">O</div>
          </div>
        </header>

        {activePage === 'Dashboard' ? (
          <>
            <section className="welcome-section">
              <div>
                <h2>Welcome back, Owner! 👋</h2>
                <p>Here's what's happening at your fitness studio today.</p>
              </div>
              <div className="date-label">
                <span>●</span> Studio Overview
              </div>
            </section>

            <section className="stats-grid">
              {stats.map((stat) => (
                <div className="stat-card" key={stat.label}>
                  <div className={`stat-icon ${stat.color}`}>{stat.icon}</div>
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
                    <h3>Revenue Overview</h3>
                    <p>Your studio's financial performance</p>
                  </div>
                  <span className="period-label">This Month</span>
                </div>

                <div className="revenue-total">₹0</div>
                <div className="revenue-caption">Total revenue this month</div>

                <div className="empty-chart">
                  <div className="chart-lines">
                    <span>₹10k</span>
                    <span>₹7.5k</span>
                    <span>₹5k</span>
                    <span>₹2.5k</span>
                    <span>₹0</span>
                  </div>
                  <div className="chart-placeholder">
                    <span>No revenue data available yet</span>
                  </div>
                </div>
              </div>

              <div className="panel attendance-panel">
                <div className="panel-header">
                  <div>
                    <h3>Today's Attendance</h3>
                    <p>Studio check-in overview</p>
                  </div>
                </div>

                <div className="attendance-number">0</div>
                <p className="attendance-caption">Members checked in today</p>

                <div className="attendance-progress">
                  <div style={{ width: '0%' }}></div>
                </div>

                <div className="attendance-footer">
                  <span>Gym: 0</span>
                  <span>Yoga: 0</span>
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
                  <button className="view-button" onClick={() => setActivePage('Clients')}>
                    View All →
                  </button>
                </div>

                <div className="empty-state">
                  <div className="empty-icon">♙</div>
                  <strong>No clients yet</strong>
                  <p>New client registrations will appear here.</p>
                  <button onClick={() => setActivePage('Clients')}>Manage Clients</button>
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h3>Upcoming Classes</h3>
                    <p>Your scheduled yoga sessions</p>
                  </div>
                  <button className="view-button" onClick={() => setActivePage('Yoga Classes')}>
                    View All →
                  </button>
                </div>

                <div className="empty-state">
                  <div className="empty-icon">◷</div>
                  <strong>No upcoming classes</strong>
                  <p>Scheduled yoga batches will appear here.</p>
                  <button onClick={() => setActivePage('Yoga Classes')}>Manage Classes</button>
                </div>
              </div>
            </section>
          </>
        ) : (
          <section className="panel page-placeholder">
            <div className="empty-icon">▦</div>
            <h3>{activePage}</h3>
            <p>This module will be developed and connected to the backend in the next steps.</p>
            <button onClick={() => setActivePage('Dashboard')}>Back to Dashboard</button>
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
