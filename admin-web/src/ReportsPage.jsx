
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
  }).format(Number(value) || 0)
}

function StatCard({ label, value, detail, icon, accent = 'purple' }) {
  return (
    <div className={`modern-report-stat ${accent}`}>
      <div className="modern-report-stat-top">
        <span className="modern-report-stat-icon">{icon}</span>
      </div>
      <span className="modern-report-stat-label">{label}</span>
      <strong className="modern-report-stat-value">
        {value ?? 0}
      </strong>
      {detail && <small>{detail}</small>}
    </div>
  )
}

function BarList({ title, data, currency = false, icon = '▥' }) {
  const entries = Object.entries(data || {})
  const maxValue = Math.max(
    ...entries.map(([, value]) => Number(value) || 0),
    1
  )

  return (
    <section className="modern-report-panel">
      <div className="modern-report-panel-heading">
        <div className="modern-report-panel-icon">{icon}</div>
        <h3>{title}</h3>
      </div>

      {entries.length === 0 ? (
        <div className="modern-report-empty">
          No data available for this period.
        </div>
      ) : (
        <div className="modern-report-bars">
          {entries.map(([label, value]) => {
            const numericValue = Number(value) || 0
            const percentage = Math.max(
              (Math.max(numericValue, 0) / maxValue) * 100,
              numericValue > 0 ? 2 : 0
            )

            return (
              <div className="modern-report-bar-row" key={label}>
                <div className="modern-report-bar-info">
                  <span>{label}</span>
                  <strong>
                    {currency ? formatCurrency(numericValue) : numericValue}
                  </strong>
                </div>

                <div className="modern-report-bar-track">
                  <div
                    className="modern-report-bar-fill"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

function ReportSection({ title, subtitle, children }) {
  return (
    <section className="modern-report-section">
      <div className="modern-report-section-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {children}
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
    <div className="modern-reports-page">
      <style>{`
        .modern-reports-page {
          display: flex;
          flex-direction: column;
          gap: 28px;
          color: #25263a;
          padding-bottom: 30px;
        }

        .modern-report-filter {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          flex-wrap: wrap;
          padding: 24px;
          background: #fff;
          border: 1px solid #ececf3;
          border-radius: 16px;
          box-shadow: 0 3px 14px rgba(30, 30, 60, 0.035);
        }

        .modern-report-filter h3 {
          margin: 0 0 6px;
          font-size: 17px;
          font-weight: 700;
        }

        .modern-report-filter p {
          margin: 0;
          color: #85869a;
          font-size: 13px;
        }

        .modern-report-filter-controls {
          display: flex;
          align-items: end;
          gap: 12px;
          flex-wrap: wrap;
        }

        .modern-report-filter-controls label {
          display: flex;
          flex-direction: column;
          gap: 7px;
          color: #66677a;
          font-size: 12px;
          font-weight: 600;
        }

        .modern-report-filter-controls input {
          min-width: 150px;
          padding: 11px 12px;
          border: 1px solid #e4e4ed;
          border-radius: 9px;
          color: #303044;
          background: #fff;
          font: inherit;
          font-size: 13px;
          outline: none;
        }

        .modern-report-filter-controls input:focus {
          border-color: #7057e8;
          box-shadow: 0 0 0 3px rgba(112, 87, 232, .10);
        }

        .modern-report-apply {
          min-height: 40px;
          padding: 0 20px;
          border: none;
          border-radius: 9px;
          background: #7057e8;
          color: #fff;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: .2s;
        }

        .modern-report-apply:hover {
          background: #5d43d2;
        }

        .modern-report-apply:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .modern-report-section {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .modern-report-section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .modern-report-section-heading h2 {
          margin: 0;
          color: #292a3e;
          font-size: 19px;
          font-weight: 750;
        }

        .modern-report-section-heading p {
          margin: 5px 0 0;
          color: #9293a5;
          font-size: 12px;
        }

        .modern-report-date {
          color: #85869a;
          font-size: 12px;
          font-weight: 500;
        }

        .modern-report-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 15px;
        }

        .modern-report-stat {
          min-width: 0;
          padding: 19px;
          border: 1px solid #ececf3;
          border-radius: 15px;
          background: #fff;
          box-shadow: 0 3px 12px rgba(30, 30, 60, .025);
          display: flex;
          flex-direction: column;
          gap: 9px;
          transition: transform .2s, box-shadow .2s;
        }

        .modern-report-stat:hover {
          transform: translateY(-2px);
          box-shadow: 0 7px 20px rgba(30, 30, 60, .07);
        }

        .modern-report-stat-top {
          display: flex;
          justify-content: flex-start;
        }

        .modern-report-stat-icon {
          width: 36px;
          height: 36px;
          display: grid;
          place-items: center;
          border-radius: 10px;
          background: #f0edff;
          color: #7057e8;
          font-size: 18px;
        }

        .modern-report-stat.green .modern-report-stat-icon {
          background: #e9f8f0;
          color: #1c9b64;
        }

        .modern-report-stat.orange .modern-report-stat-icon {
          background: #fff3e5;
          color: #d88a29;
        }

        .modern-report-stat.blue .modern-report-stat-icon {
          background: #eaf3ff;
          color: #397bd1;
        }

        .modern-report-stat.red .modern-report-stat-icon {
          background: #fff0f0;
          color: #d75a5a;
        }

        .modern-report-stat-label {
          color: #85869a;
          font-size: 12px;
          font-weight: 600;
        }

        .modern-report-stat-value {
          color: #292a3e;
          font-size: clamp(20px, 2vw, 26px);
          font-weight: 750;
          overflow-wrap: anywhere;
        }

        .modern-report-stat small {
          color: #a0a1b0;
          font-size: 11px;
          line-height: 1.4;
        }

        .modern-report-chart-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .modern-report-panel {
          min-width: 0;
          padding: 21px;
          border: 1px solid #ececf3;
          border-radius: 15px;
          background: #fff;
          box-shadow: 0 3px 12px rgba(30, 30, 60, .025);
        }

        .modern-report-panel-heading {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 22px;
        }

        .modern-report-panel-heading h3 {
          margin: 0;
          font-size: 14px;
          font-weight: 700;
          color: #333449;
        }

        .modern-report-panel-icon {
          width: 32px;
          height: 32px;
          display: grid;
          place-items: center;
          border-radius: 9px;
          background: #f0edff;
          color: #7057e8;
          font-size: 16px;
        }

        .modern-report-bars {
          display: flex;
          flex-direction: column;
          gap: 19px;
        }

        .modern-report-bar-row {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .modern-report-bar-info {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          font-size: 12px;
        }

        .modern-report-bar-info span {
          color: #77788c;
          overflow-wrap: anywhere;
        }

        .modern-report-bar-info strong {
          color: #38394e;
          font-size: 12px;
          white-space: nowrap;
        }

        .modern-report-bar-track {
          height: 8px;
          overflow: hidden;
          border-radius: 20px;
          background: #f0eff6;
        }

        .modern-report-bar-fill {
          height: 100%;
          min-width: 0;
          border-radius: 20px;
          background: linear-gradient(90deg, #7057e8, #a18df5);
          transition: width .35s ease;
        }

        .modern-report-empty {
          padding: 20px 0;
          color: #999aab;
          text-align: center;
          font-size: 13px;
        }

        .modern-report-message {
          padding: 14px 17px;
          border-radius: 11px;
          font-size: 13px;
        }

        .modern-report-error {
          background: #fff0f0;
          border: 1px solid #ffdada;
          color: #bd4242;
        }

        .modern-report-loading {
          padding: 35px;
          border: 1px solid #ececf3;
          border-radius: 15px;
          background: #fff;
          color: #77788c;
          text-align: center;
        }

        .modern-report-refreshing {
          margin: -15px 0 0;
          color: #7057e8;
          font-size: 12px;
          text-align: right;
        }

        @media (max-width: 1050px) {
          .modern-report-stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 650px) {
          .modern-report-filter {
            align-items: stretch;
            padding: 18px;
          }

          .modern-report-filter-controls {
            display: grid;
            grid-template-columns: 1fr 1fr;
          }

          .modern-report-filter-controls input {
            min-width: 0;
            width: 100%;
            box-sizing: border-box;
          }

          .modern-report-apply {
            grid-column: 1 / -1;
          }

          .modern-report-chart-grid {
            grid-template-columns: 1fr;
          }

          .modern-report-stats-grid {
            gap: 10px;
          }

          .modern-report-stat {
            padding: 14px;
          }

          .modern-report-stat-value {
            font-size: 20px;
          }

          .modern-report-section-heading h2 {
            font-size: 17px;
          }
        }
      `}</style>

      <section className="modern-report-filter">
        <div>
          <h3>Report Period</h3>
          <p>Select a date range to view studio performance.</p>
        </div>

        <div className="modern-report-filter-controls">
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
            className="modern-report-apply"
            onClick={() => loadReports()}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Apply Filter'}
          </button>
        </div>
      </section>

      {error && (
        <div className="modern-report-message modern-report-error">
          {error}
        </div>
      )}

      {loading && !report && (
        <div className="modern-report-loading">
          Loading studio reports...
        </div>
      )}

      {report && (
        <>
          <ReportSection
            title="Revenue Overview"
            subtitle="Financial performance and payment collection"
          >
            <div className="modern-report-date">
              Report period: {report.from} to {report.to}
            </div>

            <div className="modern-report-stats-grid">
              <StatCard
                label="Total Revenue"
                value={formatCurrency(report.totalRevenue)}
                detail="Completed payments only"
                icon="₹"
                accent="green"
              />

              <StatCard
                label="Outstanding Balance"
                value={formatCurrency(report.outstandingBalance)}
                detail="Current pending and active memberships"
                icon="◷"
                accent="orange"
              />

              <StatCard
                label="Total Clients"
                value={report.totalClients}
                detail="All registered clients"
                icon="♙"
                accent="blue"
              />

              <StatCard
                label="New Clients"
                value={report.newClients}
                detail="Registered in selected period"
                icon="✦"
                accent="purple"
              />
            </div>

            <div className="modern-report-chart-grid">
              <BarList
                title="Daily Revenue"
                data={report.dailyRevenue}
                currency
                icon="▥"
              />

              <BarList
                title="Monthly Revenue"
                data={report.monthlyRevenue}
                currency
                icon="▤"
              />

              <BarList
                title="Yearly Revenue"
                data={report.yearlyRevenue}
                currency
                icon="▦"
              />

              <BarList
                title="Revenue by Payment Method"
                data={report.revenueByPaymentMethod}
                currency
                icon="₹"
              />
            </div>
          </ReportSection>

          <ReportSection
            title="Clients & Memberships"
            subtitle="Client activity and membership status"
          >
            <div className="modern-report-stats-grid">
              <StatCard label="Active Clients" value={report.activeClients} icon="✓" accent="green" />
              <StatCard label="Inactive Clients" value={report.inactiveClients} icon="○" accent="orange" />
              <StatCard label="Active Memberships" value={report.activeMemberships} icon="★" accent="blue" />
              <StatCard label="Pending Memberships" value={report.pendingMemberships} icon="◷" accent="orange" />
              <StatCard label="Expired Memberships" value={report.expiredMemberships} icon="⌛" accent="red" />
              <StatCard label="Cancelled Memberships" value={report.cancelledMemberships} icon="×" accent="red" />
            </div>
          </ReportSection>

          <ReportSection
            title="Attendance"
            subtitle="Studio visits and current occupancy"
          >
            <div className="modern-report-stats-grid">
              <StatCard
                label="Total Visits"
                value={report.totalVisits}
                detail="Check-ins in selected period"
                icon="↗"
                accent="blue"
              />

              <StatCard
                label="Currently Inside"
                value={report.currentlyInside}
                detail="Clients not checked out"
                icon="●"
                accent="green"
              />
            </div>
          </ReportSection>

          <ReportSection
            title="Yoga Classes"
            subtitle="Session and booking performance"
          >
            <div className="modern-report-stats-grid">
              <StatCard label="Yoga Sessions" value={report.totalYogaSessions} icon="◉" accent="purple" />
              <StatCard label="Confirmed Bookings" value={report.confirmedYogaBookings} icon="✓" accent="green" />
              <StatCard label="Cancelled Bookings" value={report.cancelledYogaBookings} icon="×" accent="red" />
              <StatCard label="Attended Bookings" value={report.attendedYogaBookings} icon="★" accent="blue" />
              <StatCard label="No-show Bookings" value={report.noShowYogaBookings} icon="!" accent="orange" />
            </div>
          </ReportSection>

          <ReportSection
            title="Personal Training"
            subtitle="Personal training session performance"
          >
            <div className="modern-report-stats-grid">
              <StatCard label="Booked Sessions" value={report.bookedTrainingSessions} icon="◷" accent="blue" />
              <StatCard label="Completed Sessions" value={report.completedTrainingSessions} icon="✓" accent="green" />
              <StatCard label="Cancelled Sessions" value={report.cancelledTrainingSessions} icon="×" accent="red" />
              <StatCard label="No-show Sessions" value={report.noShowTrainingSessions} icon="!" accent="orange" />
            </div>
          </ReportSection>
        </>
      )}

      {loading && report && (
        <p className="modern-report-refreshing">Updating report...</p>
      )}
    </div>
  )
}

export default ReportsPage
