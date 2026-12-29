import { useEffect, useMemo, useState } from 'react'
import { getReports } from './services/api'
import {
  AttendanceIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClientsIcon,
  MembershipsIcon,
  PaymentsIcon,
  ReportsIcon,
  TrainingIcon,
  YogaIcon,
} from './components/Icons'
import {
  AlertBanner,
  Card,
  LoadingState,
  PageHeader,
  StatCard,
} from './components/UI'
import {
  HorizontalBarList,
  RadialBreakdownChart,
  VerticalBarChart,
} from './components/Charts'

function getLocalDate(date) {
  return date.toLocaleDateString('en-CA', {
    timeZone: 'Asia/Kolkata',
  })
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)
}

const METHOD_COLORS = ['#4355f6', '#6b54f6', '#16935c', '#f59e0b', '#0ea5e9']

function ReportsPage({ credentials }) {
  const today = getLocalDate(new Date())
  const firstDay = `${today.slice(0, 7)}-01`

  const [from, setFrom] = useState(firstDay)
  const [to, setTo] = useState(today)
  const [activePreset, setActivePreset] = useState('month')
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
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

    const diffDays = Math.round(
      (new Date(`${endDate}T00:00:00`) - new Date(`${startDate}T00:00:00`)) /
        86400000
    )
    if (diffDays > 365) {
      setError('Report date range cannot exceed 366 days.')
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
    let active = true
    getReports(credentials, firstDay, today)
      .then((data) => {
        if (!active) return
        setReport(data)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load reports.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [credentials, firstDay, today])

  function applyPreset(presetKey, daysBack) {
    const end = today
    let start = firstDay
    if (daysBack === 0) {
      start = today
    } else if (daysBack > 0) {
      const d = new Date()
      d.setDate(d.getDate() - daysBack)
      start = getLocalDate(d)
    }
    setActivePreset(presetKey)
    setFrom(start)
    setTo(end)
    loadReports(start, end)
  }

  const dailySeries = useMemo(() => {
    return Object.entries(report?.dailyRevenue || {}).map(([label, value]) => ({
      label,
      shortLabel: label.slice(5),
      value: Number(value) || 0,
    }))
  }, [report])

  const monthlySeries = useMemo(() => {
    return Object.entries(report?.monthlyRevenue || {}).map(([label, value]) => ({
      label,
      shortLabel: label,
      value: Number(value) || 0,
    }))
  }, [report])

  const paymentMethodSegments = useMemo(() => {
    return Object.entries(report?.revenueByPaymentMethod || {}).map(
      ([label, value], index) => ({
        label: label.replaceAll('_', ' '),
        value: Number(value) || 0,
        color: METHOD_COLORS[index % METHOD_COLORS.length],
      })
    )
  }, [report])

  return (
    <div className="ff-page-stack">
      <PageHeader
        eyebrow="Analytics & Insights"
        title="Studio Reports"
        subtitle="Analyze financial collections, membership status, attendance, and class performance."
        meta={
          report && (
            <>
              <CalendarIcon size={14} />
              <span>
                Period: {report.from} to {report.to}
              </span>
            </>
          )
        }
      />

      <Card
        title="Report Period"
        subtitle="Select a date range or preset to inspect studio performance."
        headerRight={
          <div className="ff-filter-pills">
            <button
              type="button"
              className={`ff-filter-pill ${activePreset === 'today' ? 'is-active' : ''}`}
              onClick={() => applyPreset('today', 0)}
              disabled={loading}
            >
              Today
            </button>
            <button
              type="button"
              className={`ff-filter-pill ${activePreset === 'week' ? 'is-active' : ''}`}
              onClick={() => applyPreset('week', 6)}
              disabled={loading}
            >
              Last 7 Days
            </button>
            <button
              type="button"
              className={`ff-filter-pill ${activePreset === 'month' ? 'is-active' : ''}`}
              onClick={() => applyPreset('month', -1)}
              disabled={loading}
            >
              This Month
            </button>
          </div>
        }
      >
        <div className="ff-form-grid cols-3" style={{ alignItems: 'end' }}>
          <div className="ff-field">
            <label htmlFor="report-from">From</label>
            <input
              id="report-from"
              className="ff-input"
              type="date"
              value={from}
              max={to}
              onChange={(event) => {
                setActivePreset('custom')
                setFrom(event.target.value)
              }}
            />
          </div>

          <div className="ff-field">
            <label htmlFor="report-to">To</label>
            <input
              id="report-to"
              className="ff-input"
              type="date"
              value={to}
              min={from}
              onChange={(event) => {
                setActivePreset('custom')
                setTo(event.target.value)
              }}
            />
          </div>

          <div className="ff-field">
            <button
              type="button"
              className="ff-btn ff-btn-primary"
              onClick={() => loadReports()}
              disabled={loading}
            >
              <ReportsIcon size={15} />
              {loading ? 'Loading...' : 'Apply Filter'}
            </button>
          </div>
        </div>
      </Card>

      {error && (
        <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      )}

      {loading && !report && (
        <LoadingState message="Loading studio reports..." rows={5} />
      )}

      {report && (
        <>
          <section className="ff-stats-grid">
            <StatCard
              featured
              label="Total Revenue"
              value={formatCurrency(report.totalRevenue)}
              description="Completed payments only"
              icon={<PaymentsIcon size={19} />}
              badge={{ text: `${report.from} → ${report.to}` }}
            />
            <StatCard
              label="Outstanding Balance"
              value={formatCurrency(report.outstandingBalance)}
              description="Pending and active memberships"
              icon={<AttendanceIcon size={19} />}
              tone="amber"
            />
            <StatCard
              label="Total Clients"
              value={report.totalClients}
              description="All registered clients"
              icon={<ClientsIcon size={19} />}
              tone="blue"
            />
            <StatCard
              label="New Clients"
              value={report.newClients}
              description="Registered in selected period"
              icon={<CheckCircleIcon size={19} />}
              tone="purple"
            />
          </section>

          <section className="ff-grid-asymmetric">
            <Card
              title="Daily Revenue"
              subtitle="Completed collections across the selected period"
            >
              <VerticalBarChart
                data={dailySeries}
                primaryLabel="Daily Revenue (INR)"
                valueFormatter={(v) => formatCurrency(v)}
              />
            </Card>

            <Card
              title="Revenue by Payment Method"
              subtitle="Distribution across payment channels"
            >
              <RadialBreakdownChart
                segments={paymentMethodSegments}
                centerValue={formatCurrency(report.totalRevenue)}
                centerLabel="Total Collected"
                valueFormatter={(v) => formatCurrency(v)}
              />
            </Card>
          </section>

          <section className="ff-grid-2">
            <Card
              title="Monthly Revenue"
              subtitle="Month-by-month revenue performance"
            >
              <VerticalBarChart
                data={monthlySeries}
                primaryLabel="Monthly Revenue (INR)"
                valueFormatter={(v) => formatCurrency(v)}
              />
            </Card>

            <Card
              title="Yearly Revenue"
              subtitle="Annual totals from completed payments"
            >
              <HorizontalBarList
                data={report.yearlyRevenue}
                valueFormatter={(v) => formatCurrency(v)}
              />
            </Card>
          </section>

          <Card
            title="Clients & Memberships"
            subtitle="Client activity and membership lifecycle counts"
          >
            <section className="ff-stats-grid cols-3">
              <StatCard
                label="Active Clients"
                value={report.activeClients}
                icon={<CheckCircleIcon size={18} />}
                tone="green"
              />
              <StatCard
                label="Inactive Clients"
                value={report.inactiveClients}
                icon={<ClientsIcon size={18} />}
                tone="amber"
              />
              <StatCard
                label="Active Memberships"
                value={report.activeMemberships}
                icon={<MembershipsIcon size={18} />}
                tone="blue"
              />
              <StatCard
                label="Pending Memberships"
                value={report.pendingMemberships}
                icon={<AttendanceIcon size={18} />}
                tone="amber"
              />
              <StatCard
                label="Expired Memberships"
                value={report.expiredMemberships}
                icon={<MembershipsIcon size={18} />}
                tone="red"
              />
              <StatCard
                label="Cancelled Memberships"
                value={report.cancelledMemberships}
                icon={<MembershipsIcon size={18} />}
                tone="red"
              />
            </section>
          </Card>

          <Card
            title="Attendance"
            subtitle="Studio visits and current on-site occupancy"
          >
            <section className="ff-stats-grid cols-2">
              <StatCard
                label="Total Visits"
                value={report.totalVisits}
                description="Check-ins in selected period"
                icon={<AttendanceIcon size={19} />}
                tone="blue"
              />
              <StatCard
                label="Currently Inside"
                value={report.currentlyInside}
                description="Clients not checked out yet"
                icon={<CheckCircleIcon size={19} />}
                tone="green"
              />
            </section>
          </Card>

          <Card
            title="Yoga Classes"
            subtitle="Session and booking performance"
          >
            <section className="ff-stats-grid">
              <StatCard
                label="Yoga Sessions"
                value={report.totalYogaSessions}
                icon={<YogaIcon size={18} />}
                tone="purple"
              />
              <StatCard
                label="Confirmed Bookings"
                value={report.confirmedYogaBookings}
                icon={<CheckCircleIcon size={18} />}
                tone="green"
              />
              <StatCard
                label="Attended Bookings"
                value={report.attendedYogaBookings}
                icon={<YogaIcon size={18} />}
                tone="blue"
              />
              <StatCard
                label="Cancelled / No-show"
                value={`${report.cancelledYogaBookings ?? 0} / ${report.noShowYogaBookings ?? 0}`}
                description={`${report.cancelledYogaBookings ?? 0} cancelled · ${report.noShowYogaBookings ?? 0} no-show`}
                icon={<AttendanceIcon size={18} />}
                tone="amber"
              />
            </section>
          </Card>

          <Card
            title="Personal Training"
            subtitle="1-on-1 training session outcomes"
          >
            <section className="ff-stats-grid">
              <StatCard
                label="Booked Sessions"
                value={report.bookedTrainingSessions}
                icon={<TrainingIcon size={18} />}
                tone="blue"
              />
              <StatCard
                label="Completed Sessions"
                value={report.completedTrainingSessions}
                icon={<CheckCircleIcon size={18} />}
                tone="green"
              />
              <StatCard
                label="Cancelled Sessions"
                value={report.cancelledTrainingSessions}
                icon={<TrainingIcon size={18} />}
                tone="red"
              />
              <StatCard
                label="No-show Sessions"
                value={report.noShowTrainingSessions}
                icon={<AttendanceIcon size={18} />}
                tone="amber"
              />
            </section>
          </Card>
        </>
      )}

      {loading && report && (
        <p className="ff-field-hint" style={{ textAlign: 'right', margin: 0 }}>
          Updating report...
        </p>
      )}
    </div>
  )
}

export default ReportsPage
