
import { useEffect, useState } from 'react'
import { getReports } from './services/api'

function getLocalDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0)
}

function StatCard({ label, value, detail }) {
  return (
    <div className="report-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </div>
  )
}

function BarList({ title, data, currency = false }) {
  const entries = Object.entries(data || {})
  const maxValue = Math.max(
    ...entries.map(([, value]) => Number(value)),
    1
  )

  return (
    <section className="panel report-panel">
      <div className="panel-header">
        <div>
          <h3>{title}</h3>
        </div>
      </div>

      {entries.length === 0 ? (
        <p className="report-empty">No data available for this period.</p>
      ) : (
        <div className="report-bars">
          {entries.map(([label, value]) => (
            <div className="report-bar-row" key={label}>
              <div className="report-bar-label">
                <span>{label}</span>
                <strong>
                  {currency ? formatCurrency(value) : value}
                </strong>
              </div>

              <div className="report-bar-track">
                <div
                  className="report-bar-fill"
                  style={{
                    width: `${Math.max(
                      (Number(value) / maxValue) * 100,
                      2
                    )}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function ReportsPage({ credentials }) {
  const today = getLocalDate(new Date())
  const firstDay = `${today.slice(0, 7)}-01`

  const [from, setFrom] = useState(firstDay)
  const [to, setTo] = useState(today)
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function loadReports(startDate = from, endDate = to) {
    if (!startDate || !endDate) {
      setError('Please select both dates.')
      return
    }

    if (startDate > endDate) {
      setError('Start date cannot be after end date.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const data = await getReports(credentials, startDate, endDate)
      setReport(data)
    } catch (err) {
      setError(err.message || 'Unable to load reports.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReports(firstDay, today)
  }, [credentials])

  return (
    <div className="reports-page">
      <section className="report-filter panel">
        <div>
          <h3>Report Period</h3>
          <p>Select a date range to view studio performance.</p>
        </div>

        <div className="report-filter-controls">
          <label>
            From
            <input
              type="date"
              value={from}
              max={to}
              onChange={(event) => setFrom(event.target.value)}
            />
          </label>

          <label>
            To
            <input
              type="date"
              value={to}
              min={from}
              onChange={(event) => setTo(event.target.value)}
            />
          </label>

          <button
            className="report-apply-button"
            onClick={() => loadReports()}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Apply Filter'}
          </button>
        </div>
      </section>

      {error && <div className="report-error">{error}</div>}

      {loading && !report && (
        <div className="panel report-loading">Loading reports...</div>
      )}

      {report && (
        <>
          <section className="report-section">
            <div className="report-section-heading">
              <h2>Revenue Overview</h2>
              <span>{report.from} to {report.to}</span>
            </div>

            <div className="report-stats-grid">
              <StatCard
                label="Total Revenue"
                value={formatCurrency(report.totalRevenue)}
                detail="Completed payments only"
              />

              <StatCard
                label="Outstanding Balance"
                value={formatCurrency(report.outstandingBalance)}
                detail="Current pending and active memberships"
              />

              <StatCard
                label="Total Clients"
                value={report.totalClients}
                detail="All registered clients"
              />

              <StatCard
                label="New Clients"
                value={report.newClients}
                detail="Registered in selected period"
              />
            </div>

            <div className="report-chart-grid">
              <BarList title="Daily Revenue" data={report.dailyRevenue} currency />
              <BarList title="Monthly Revenue" data={report.monthlyRevenue} currency />
              <BarList title="Yearly Revenue" data={report.yearlyRevenue} currency />
              <BarList title="Revenue by Payment Method" data={report.revenueByPaymentMethod} currency />
            </div>
          </section>

          <section className="report-section">
            <div className="report-section-heading">
              <h2>Clients & Memberships</h2>
            </div>

            <div className="report-stats-grid">
              <StatCard label="Active Clients" value={report.activeClients} />
              <StatCard label="Inactive Clients" value={report.inactiveClients} />
              <StatCard label="Active Memberships" value={report.activeMemberships} />
              <StatCard label="Pending Memberships" value={report.pendingMemberships} />
              <StatCard label="Expired Memberships" value={report.expiredMemberships} />
              <StatCard label="Cancelled Memberships" value={report.cancelledMemberships} />
            </div>
          </section>

          <section className="report-section">
            <div className="report-section-heading">
              <h2>Attendance</h2>
            </div>

            <div className="report-stats-grid">
              <StatCard label="Total Visits" value={report.totalVisits} detail="Check-ins in selected period" />
              <StatCard label="Currently Inside" value={report.currentlyInside} detail="Clients not checked out" />
            </div>
          </section>

          <section className="report-section">
            <div className="report-section-heading">
              <h2>Yoga Classes</h2>
            </div>

            <div className="report-stats-grid">
              <StatCard label="Yoga Sessions" value={report.totalYogaSessions} />
              <StatCard label="Confirmed Bookings" value={report.confirmedYogaBookings} />
              <StatCard label="Cancelled Bookings" value={report.cancelledYogaBookings} />
              <StatCard label="Attended Bookings" value={report.attendedYogaBookings} />
              <StatCard label="No-show Bookings" value={report.noShowYogaBookings} />
            </div>
          </section>

          <section className="report-section">
            <div className="report-section-heading">
              <h2>Personal Training</h2>
            </div>

            <div className="report-stats-grid">
              <StatCard label="Booked Sessions" value={report.bookedTrainingSessions} />
              <StatCard label="Completed Sessions" value={report.completedTrainingSessions} />
              <StatCard label="Cancelled Sessions" value={report.cancelledTrainingSessions} />
              <StatCard label="No-show Sessions" value={report.noShowTrainingSessions} />
            </div>
          </section>
        </>
      )}

      {loading && report && (
        <p className="report-refreshing">Updating report...</p>
      )}
    </div>
  )
}

export default ReportsPage
