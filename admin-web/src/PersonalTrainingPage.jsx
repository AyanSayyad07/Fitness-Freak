import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getPersonalTrainingBookings,
  createPersonalTrainingBooking,
  cancelPersonalTrainingBooking,
  completePersonalTrainingBooking,
  markPersonalTrainingNoShow,
  getClients,
  getStaff,
} from './services/api'
import {
  AttendanceIcon,
  CalendarIcon,
  CheckCircleIcon,
  PlusIcon,
  RefreshIcon,
  TrainingIcon,
} from './components/Icons'
import {
  AlertBanner,
  Card,
  ConfirmDialog,
  EmptyState,
  FilterPills,
  LoadingState,
  PageHeader,
  Pagination,
  SearchInput,
  StatCard,
  StatusBadge,
} from './components/UI'

const PAGE_SIZE = 10

function PersonalTrainingPage({ credentials, onToast }) {
  const [bookings, setBookings] = useState([])
  const [clients, setClients] = useState([])
  const [staff, setStaff] = useState([])
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [actionLoading, setActionLoading] = useState('')
  const [cancelTarget, setCancelTarget] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [now, setNow] = useState(() => Date.now())
  const [form, setForm] = useState({
    clientId: '',
    trainerId: '',
    date: '',
    startTime: '',
    endTime: '',
    notes: '',
  })

  const fetchPTData = useCallback(async () => {
    const [bookingResult, clientResult, staffResult] =
      await Promise.allSettled([
        getPersonalTrainingBookings(credentials),
        getClients(credentials),
        getStaff(credentials),
      ])

    if (bookingResult.status === 'rejected') {
      throw bookingResult.reason
    }

    return {
      bookings: Array.isArray(bookingResult.value) ? bookingResult.value : [],
      clients:
        clientResult.status === 'fulfilled' && Array.isArray(clientResult.value)
          ? clientResult.value.filter((client) => client.status === 'ACTIVE')
          : [],
      staff:
        staffResult.status === 'fulfilled' && Array.isArray(staffResult.value)
          ? staffResult.value.filter((person) => person.status === 'ACTIVE')
          : [],
    }
  }, [credentials])

  const loadData = useCallback(
    async (showLoader = true) => {
      if (showLoader) setLoading(true)
      setError('')

      try {
        const data = await fetchPTData()
        setBookings(data.bookings)
        setClients(data.clients)
        setStaff(data.staff)
        setNow(Date.now())
      } catch (err) {
        setError(err.message || 'Unable to load Personal Training data.')
      } finally {
        if (showLoader) setLoading(false)
      }
    },
    [fetchPTData]
  )

  useEffect(() => {
    let active = true
    fetchPTData()
      .then((data) => {
        if (!active) return
        setBookings(data.bookings)
        setClients(data.clients)
        setStaff(data.staff)
        setNow(Date.now())
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load Personal Training data.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchPTData])

  function updateForm(event) {
    const { name, value } = event.target
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function handleCreateBooking(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (
      !form.clientId ||
      !form.trainerId ||
      !form.date ||
      !form.startTime ||
      !form.endTime
    ) {
      setError('Please complete all required booking fields.')
      return
    }

    const start = new Date(`${form.date}T${form.startTime}`)
    const end = new Date(`${form.date}T${form.endTime}`)

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      setError('Please enter a valid date and time.')
      return
    }

    if (start <= new Date()) {
      setError('Booking must be scheduled in the future.')
      return
    }

    if (end <= start) {
      setError('End time must be later than start time.')
      return
    }

    setSaving(true)

    try {
      const bookingData = {
        clientId: form.clientId,
        trainerId: form.trainerId,
        startAt: start.toISOString(),
        endAt: end.toISOString(),
        notes: form.notes.trim(),
      }

      await createPersonalTrainingBooking(credentials, bookingData)

      setForm({
        clientId: '',
        trainerId: '',
        date: '',
        startTime: '',
        endTime: '',
        notes: '',
      })

      const msg = 'Personal Training booking created successfully.'
      setSuccess(msg)
      onToast?.(msg, 'success')
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to create booking.')
    } finally {
      setSaving(false)
    }
  }

  async function handleAction(id, action) {
    setError('')
    setSuccess('')
    setActionLoading(`${id}-${action}`)

    try {
      if (action === 'cancel') {
        await cancelPersonalTrainingBooking(credentials, id)
      } else if (action === 'complete') {
        await completePersonalTrainingBooking(credentials, id)
      } else if (action === 'no-show') {
        await markPersonalTrainingNoShow(credentials, id)
      }

      const msg = 'Booking status updated successfully.'
      setSuccess(msg)
      onToast?.(msg, 'success')
      setCancelTarget(null)
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to update booking.')
      setCancelTarget(null)
    } finally {
      setActionLoading('')
    }
  }

  function studioDate(value) {
    if (!value) return ''

    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(value))
  }

  const today = studioDate(new Date(now))

  const counts = {
    total: bookings.length,
    booked: bookings.filter((b) => b.status === 'BOOKED').length,
    completed: bookings.filter((b) => b.status === 'COMPLETED').length,
    cancelled: bookings.filter((b) => b.status === 'CANCELLED').length,
    noShow: bookings.filter((b) => b.status === 'NO_SHOW').length,
    today: bookings.filter(
      (b) =>
        b.status === 'BOOKED' &&
        studioDate(b.startAt) === today &&
        b.endAt &&
        new Date(b.endAt).getTime() >= now
    ).length,
    upcoming: bookings.filter(
      (b) => b.status === 'BOOKED' && studioDate(b.startAt) > today
    ).length,
    past: bookings.filter(
      (b) =>
        b.status !== 'CANCELLED' &&
        b.endAt &&
        new Date(b.endAt).getTime() < now
    ).length,
  }

  const filteredBookings = useMemo(() => {
    const term = search.trim().toLowerCase()
    return bookings.filter((booking) => {
      const matchesFilter = filter === 'ALL' || booking.status === filter
      const matchesSearch =
        !term ||
        (booking.clientName || '').toLowerCase().includes(term) ||
        (booking.trainerName || '').toLowerCase().includes(term) ||
        (booking.notes || '').toLowerCase().includes(term)
      return matchesFilter && matchesSearch
    })
  }, [bookings, filter, search])

  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

  const paginatedBookings = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredBookings.slice(start, start + PAGE_SIZE)
  }, [filteredBookings, safePage])

  const filters = [
    { value: 'ALL', label: 'All', count: counts.total },
    { value: 'BOOKED', label: 'Booked', count: counts.booked },
    { value: 'COMPLETED', label: 'Completed', count: counts.completed },
    { value: 'CANCELLED', label: 'Cancelled', count: counts.cancelled },
    { value: 'NO_SHOW', label: 'No-show', count: counts.noShow },
  ]

  const timeRangeInvalid =
    Boolean(form.startTime && form.endTime && form.endTime <= form.startTime)

  return (
    <div className="ff-page-stack">
      <PageHeader
        eyebrow="1-on-1 Coaching"
        title="Personal Training"
        subtitle="Schedule personal training sessions, assign trainers, and track completion."
        actions={
          <button
            type="button"
            className="ff-btn ff-btn-secondary"
            onClick={() => loadData()}
            disabled={loading}
          >
            <RefreshIcon size={15} />
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        }
      />

      <section className="ff-stats-grid">
        <StatCard
          featured
          label="Total Bookings"
          value={counts.total}
          description={`${counts.today} remaining today`}
          icon={<TrainingIcon size={19} />}
          badge={{ text: 'Coaching' }}
        />
        <StatCard
          label="Booked Sessions"
          value={counts.booked}
          description={`${counts.upcoming} upcoming future dates`}
          icon={<CalendarIcon size={19} />}
          tone="blue"
          badge={{ text: 'Booked', tone: 'info' }}
        />
        <StatCard
          label="Completed"
          value={counts.completed}
          description={`${counts.past} past sessions ended`}
          icon={<CheckCircleIcon size={19} />}
          tone="green"
          badge={{ text: 'Completed', tone: 'success' }}
        />
        <StatCard
          label="Cancelled"
          value={counts.cancelled}
          description={`${counts.noShow} no-show recorded`}
          icon={<AttendanceIcon size={19} />}
          tone="amber"
        />
      </section>

      <section className="ff-stats-grid cols-3">
        <StatCard
          label="Today's Sessions"
          value={counts.today}
          description="Sessions remaining today"
          icon={<AttendanceIcon size={18} />}
          tone="blue"
        />
        <StatCard
          label="Upcoming Sessions"
          value={counts.upcoming}
          description="Booked for future dates"
          icon={<CalendarIcon size={18} />}
          tone="purple"
        />
        <StatCard
          label="Past Sessions"
          value={counts.past}
          description="Non-cancelled sessions that have ended"
          icon={<CheckCircleIcon size={18} />}
          tone="green"
        />
      </section>

      {error && (
        <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      )}
      {success && (
        <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />
      )}

      <Card
        eyebrow="New Appointment"
        title="Create New Booking"
        subtitle="Assign an active client and trainer to a personal training session."
      >
        <form onSubmit={handleCreateBooking}>
          <div className="ff-form-grid cols-3">
            <div className="ff-field">
              <label htmlFor="pt-client">Select Client *</label>
              <select
                id="pt-client"
                className="ff-select"
                name="clientId"
                value={form.clientId}
                onChange={updateForm}
                required
              >
                <option value="">Choose a client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div className="ff-field">
              <label htmlFor="pt-trainer">Select Trainer *</label>
              <select
                id="pt-trainer"
                className="ff-select"
                name="trainerId"
                value={form.trainerId}
                onChange={updateForm}
                required
              >
                <option value="">Choose a trainer</option>
                {staff.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div className="ff-field">
              <label htmlFor="pt-date">Session Date *</label>
              <input
                id="pt-date"
                className="ff-input"
                type="date"
                name="date"
                value={form.date}
                min={today}
                onChange={updateForm}
                required
              />
            </div>

            <div className="ff-field">
              <label htmlFor="pt-start">Start Time *</label>
              <input
                id="pt-start"
                className="ff-input"
                type="time"
                name="startTime"
                value={form.startTime}
                onChange={updateForm}
                required
              />
            </div>

            <div className="ff-field">
              <label htmlFor="pt-end">End Time *</label>
              <input
                id="pt-end"
                className="ff-input"
                type="time"
                name="endTime"
                value={form.endTime}
                onChange={updateForm}
                required
              />
              {timeRangeInvalid && (
                <span className="ff-field-error">
                  End time must be later than start time.
                </span>
              )}
            </div>

            <div className="ff-field">
              <label htmlFor="pt-notes">Session Notes</label>
              <input
                id="pt-notes"
                className="ff-input"
                type="text"
                name="notes"
                value={form.notes}
                onChange={updateForm}
                placeholder="Add goals or instructions (optional)"
              />
            </div>
          </div>

          <div
            className="ff-form-actions"
            style={{ justifyContent: 'space-between' }}
          >
            <span className="ff-field-hint">
              * Required fields. Client must have an active PT membership.
            </span>
            <button
              className="ff-btn ff-btn-primary"
              type="submit"
              disabled={saving || timeRangeInvalid}
            >
              <PlusIcon size={15} />
              {saving ? 'Creating booking...' : 'Create Booking'}
            </button>
          </div>
        </form>
      </Card>

      <Card
        title="Training Sessions"
        subtitle={`Showing ${filteredBookings.length} of ${bookings.length} personal training appointments`}
      >
        <div className="ff-toolbar">
          <div className="ff-toolbar-left">
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value)
                setPage(1)
              }}
              placeholder="Search client, trainer or notes..."
            />
            <FilterPills
              value={filter}
              onChange={(value) => {
                setFilter(value)
                setPage(1)
              }}
              options={filters}
            />
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading sessions..." rows={5} />
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            icon={<TrainingIcon size={22} />}
            title="No bookings found"
            description="There are no personal training sessions matching your filter."
          />
        ) : (
          <>
            <div className="ff-table-wrap">
              <table className="ff-table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Trainer</th>
                    <th>Session Date</th>
                    <th>Time</th>
                    <th>Notes</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedBookings.map((booking) => (
                    <tr key={booking.id}>
                      <td>
                        <strong style={{ color: 'var(--ff-text-primary)' }}>
                          {booking.clientName || '—'}
                        </strong>
                        <span className="ff-cell-sub">Client</span>
                      </td>

                      <td>
                        <strong style={{ color: 'var(--ff-text-primary)' }}>
                          {booking.trainerName || '—'}
                        </strong>
                        <span className="ff-cell-sub">Trainer</span>
                      </td>

                      <td>
                        {booking.startAt
                          ? new Date(booking.startAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              timeZone: 'Asia/Kolkata',
                            })
                          : '—'}
                      </td>

                      <td>
                        {booking.startAt
                          ? new Date(booking.startAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              timeZone: 'Asia/Kolkata',
                            })
                          : '—'}
                        {' – '}
                        {booking.endAt
                          ? new Date(booking.endAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              timeZone: 'Asia/Kolkata',
                            })
                          : '—'}
                      </td>

                      <td>{booking.notes || '—'}</td>

                      <td>
                        <StatusBadge status={booking.status || 'UNKNOWN'} />
                      </td>

                      <td>
                        {booking.status === 'BOOKED' ? (
                          <div className="ff-row-actions">
                            <button
                              type="button"
                              className="ff-btn ff-btn-soft ff-btn-sm"
                              disabled={Boolean(actionLoading)}
                              onClick={() => handleAction(booking.id, 'complete')}
                            >
                              {actionLoading === `${booking.id}-complete`
                                ? '...'
                                : 'Complete'}
                            </button>

                            <button
                              type="button"
                              className="ff-btn ff-btn-secondary ff-btn-sm"
                              disabled={Boolean(actionLoading)}
                              onClick={() => handleAction(booking.id, 'no-show')}
                            >
                              {actionLoading === `${booking.id}-no-show`
                                ? '...'
                                : 'No-show'}
                            </button>

                            <button
                              type="button"
                              className="ff-btn ff-btn-danger-outline ff-btn-sm"
                              disabled={Boolean(actionLoading)}
                              onClick={() => setCancelTarget(booking)}
                            >
                              {actionLoading === `${booking.id}-cancel`
                                ? '...'
                                : 'Cancel'}
                            </button>
                          </div>
                        ) : (
                          <span className="ff-cell-sub">No actions available</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={safePage}
              totalItems={filteredBookings.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Training Booking"
        message={`Are you sure you want to cancel ${cancelTarget?.clientName || 'this'} booking?`}
        confirmLabel="Cancel Booking"
        tone="danger"
        loading={Boolean(actionLoading)}
        onConfirm={() => handleAction(cancelTarget.id, 'cancel')}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  )
}

export default PersonalTrainingPage
