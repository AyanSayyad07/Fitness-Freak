
import { useEffect, useState } from 'react'
import {
  getPersonalTrainingBookings,
  createPersonalTrainingBooking,
  cancelPersonalTrainingBooking,
  completePersonalTrainingBooking,
  markPersonalTrainingNoShow,
  getClients,
  getStaff,
} from './services/api'

function PersonalTrainingPage({ credentials }) {
  const [bookings, setBookings] = useState([])
  const [clients, setClients] = useState([])
  const [staff, setStaff] = useState([])
  const [filter, setFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [actionLoading, setActionLoading] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [form, setForm] = useState({
    clientId: '',
    trainerId: '',
    date: '',
    startTime: '',
    endTime: '',
    notes: '',
  })

  async function loadData(showLoader = true) {
    if (showLoader) setLoading(true)
    setError('')

    try {
      const [bookingData, clientData, staffData] = await Promise.all([
        getPersonalTrainingBookings(credentials),
        getClients(credentials),
        getStaff(credentials),
      ])

      setBookings(Array.isArray(bookingData) ? bookingData : [])
      setClients(
        Array.isArray(clientData)
          ? clientData.filter((client) => client.status === 'ACTIVE')
          : []
      )
      setStaff(
        Array.isArray(staffData)
          ? staffData.filter((person) => person.status === 'ACTIVE')
          : []
      )
    } catch (err) {
      setError(err.message || 'Unable to load Personal Training data.')
    } finally {
      if (showLoader) setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [credentials])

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

      setSuccess('Personal Training booking created successfully.')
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

      setSuccess('Booking status updated successfully.')
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to update booking.')
    } finally {
      setActionLoading('')
    }
  }

  // Always calculate session dates using the studio timezone.
  function studioDate(value) {
    if (!value) return ''

    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(value))
  }

  const today = studioDate(new Date())
  const now = Date.now()

  const counts = {
    total: bookings.length,
    booked: bookings.filter((b) => b.status === 'BOOKED').length,
    completed: bookings.filter((b) => b.status === 'COMPLETED').length,
    cancelled: bookings.filter((b) => b.status === 'CANCELLED').length,

    today: bookings.filter(
      (b) =>
        b.status === 'BOOKED' &&
        studioDate(b.startAt) === today &&
        b.endAt &&
        new Date(b.endAt).getTime() >= now
    ).length,

    upcoming: bookings.filter(
      (b) =>
        b.status === 'BOOKED' &&
        studioDate(b.startAt) > today
    ).length,

    past: bookings.filter(
      (b) =>
        b.status !== 'CANCELLED' &&
        b.endAt &&
        new Date(b.endAt).getTime() < now
    ).length,
  }

  const filteredBookings =
    filter === 'ALL'
      ? bookings
      : bookings.filter((booking) => booking.status === filter)

  const filters = [
    { value: 'ALL', label: 'All bookings' },
    { value: 'BOOKED', label: 'Booked' },
    { value: 'COMPLETED', label: 'Completed' },
    { value: 'CANCELLED', label: 'Cancelled' },
    { value: 'NO_SHOW', label: 'No-show' },
  ]

  return (
    <div className="pt-page">
      <style>{`
        .pt-page {
          width: 100%;
          max-width: 1500px;
          margin: 0 auto;
          padding: 8px 0 30px;
          color: #20243a;
        }

        .pt-page * {
          box-sizing: border-box;
        }

        .pt-hero {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          padding: 28px 32px;
          margin-bottom: 22px;
          border-radius: 18px;
          color: white;
          background: linear-gradient(120deg, #5140b8, #8068ed);
          box-shadow: 0 10px 28px rgba(91, 70, 190, 0.16);
        }

        .pt-hero h2 {
          margin: 0 0 8px;
          font-size: 24px;
          font-weight: 750;
          color: white;
        }

        .pt-hero p {
          margin: 0;
          color: rgba(255,255,255,.82);
          font-size: 14px;
        }

        .pt-hero-icon {
          width: 58px;
          height: 58px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 17px;
          background: rgba(255,255,255,.17);
          font-size: 28px;
        }

        .pt-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 22px;
        }

        .pt-stat {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
          padding: 19px;
          background: white;
          border: 1px solid #ececf4;
          border-radius: 15px;
          box-shadow: 0 3px 12px rgba(35, 32, 70, .035);
        }

        .pt-stat-icon {
          width: 45px;
          height: 45px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
          border-radius: 13px;
          font-size: 21px;
          font-weight: 700;
        }

        .pt-stat-icon.purple { background: #f0edff; color: #7057e8; }
        .pt-stat-icon.blue { background: #eaf3ff; color: #3978d7; }
        .pt-stat-icon.green { background: #e8f8ef; color: #269b60; }
        .pt-stat-icon.orange { background: #fff3e6; color: #e28b35; }

        .pt-stat-label {
          color: #777b90;
          font-size: 12px;
          margin-bottom: 5px;
        }

        .pt-stat-value {
          font-size: 25px;
          line-height: 1.1;
          font-weight: 750;
          color: #262941;
        }

        /* Today's, upcoming and past session overview */
        .pt-schedule-overview {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 22px;
        }

        .pt-schedule-card {
          display: flex;
          align-items: center;
          gap: 15px;
          min-width: 0;
          padding: 20px;
          background: white;
          border: 1px solid #ececf4;
          border-radius: 15px;
          box-shadow: 0 3px 12px rgba(35, 32, 70, .035);
        }

        .pt-schedule-icon {
          width: 48px;
          height: 48px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 14px;
          font-size: 22px;
          font-weight: 700;
        }

        .pt-schedule-icon.today {
          color: #3978d7;
          background: #eaf3ff;
        }

        .pt-schedule-icon.upcoming {
          color: #7057e8;
          background: #f0edff;
        }

        .pt-schedule-icon.past {
          color: #269b60;
          background: #e8f8ef;
        }

        .pt-schedule-label {
          margin-bottom: 5px;
          color: #777b90;
          font-size: 12px;
          font-weight: 600;
        }

        .pt-schedule-value {
          color: #262941;
          font-size: 27px;
          line-height: 1.1;
          font-weight: 750;
        }

        .pt-schedule-description {
          margin-top: 5px;
          color: #999bad;
          font-size: 11px;
        }

        .pt-panel {
          background: white;
          border: 1px solid #ececf3;
          border-radius: 16px;
          padding: 23px;
          margin-bottom: 22px;
          box-shadow: 0 4px 16px rgba(35, 32, 70, .035);
          min-width: 0;
        }

        .pt-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 22px;
        }

        .pt-panel-header h3 {
          margin: 0 0 5px;
          font-size: 17px;
          font-weight: 750;
          color: #252941;
        }

        .pt-panel-header p {
          margin: 0;
          color: #85889a;
          font-size: 13px;
        }

        .pt-section-icon {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          border-radius: 12px;
          background: #f0edff;
          color: #7057e8;
          font-size: 19px;
          flex-shrink: 0;
        }

        .pt-header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .pt-form-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }

        .pt-field {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .pt-field label {
          color: #4d5065;
          font-size: 13px;
          font-weight: 650;
        }

        .pt-field input,
        .pt-field select {
          width: 100%;
          min-width: 0;
          height: 44px;
          padding: 0 12px;
          border: 1px solid #e3e4ed;
          border-radius: 9px;
          background: #fff;
          color: #292c43;
          font-size: 13px;
          outline: none;
          transition: border .2s, box-shadow .2s;
        }

        .pt-field input:focus,
        .pt-field select:focus {
          border-color: #8068ed;
          box-shadow: 0 0 0 3px rgba(112, 87, 232, .11);
        }

        .pt-field input::placeholder {
          color: #a4a6b4;
        }

        .pt-form-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-top: 21px;
          padding-top: 18px;
          border-top: 1px solid #f0f0f5;
        }

        .pt-form-hint {
          color: #9294a4;
          font-size: 12px;
        }

        .pt-primary-button {
          min-height: 43px;
          padding: 0 20px;
          border: none;
          border-radius: 9px;
          color: white;
          background: #7057e8;
          font-size: 13px;
          font-weight: 650;
          cursor: pointer;
          transition: background .2s, transform .2s;
        }

        .pt-primary-button:hover {
          background: #5e46d1;
          transform: translateY(-1px);
        }

        .pt-primary-button:disabled {
          opacity: .6;
          cursor: not-allowed;
          transform: none;
        }

        .pt-refresh-button {
          padding: 9px 14px;
          border: 1px solid #e5e3f1;
          border-radius: 9px;
          background: white;
          color: #6552c7;
          font-size: 12px;
          font-weight: 650;
          cursor: pointer;
        }

        .pt-refresh-button:hover {
          background: #f6f4ff;
        }

        .pt-alert {
          padding: 13px 16px;
          border-radius: 10px;
          margin-bottom: 16px;
          font-size: 13px;
        }

        .pt-alert.error {
          color: #b83b45;
          background: #fff0f0;
          border: 1px solid #ffd9dc;
        }

        .pt-alert.success {
          color: #218354;
          background: #edfaf3;
          border: 1px solid #d0f0dd;
        }

        .pt-filter-row {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 18px;
        }

        .pt-filter {
          padding: 9px 14px;
          border: 1px solid #e9e8f0;
          border-radius: 8px;
          background: white;
          color: #74778b;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }

        .pt-filter:hover {
          border-color: #bcb1f3;
          color: #7057e8;
        }

        .pt-filter.active {
          color: white;
          background: #7057e8;
          border-color: #7057e8;
        }

        .pt-table-wrap {
          width: 100%;
          overflow-x: auto;
          border: 1px solid #efeff4;
          border-radius: 11px;
        }

        .pt-table {
          width: 100%;
          min-width: 760px;
          border-collapse: collapse;
          text-align: left;
        }

        .pt-table th {
          padding: 14px 16px;
          color: #85879a;
          background: #fafaff;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .45px;
          white-space: nowrap;
        }

        .pt-table td {
          padding: 15px 16px;
          border-top: 1px solid #f0f0f5;
          color: #4c4f63;
          font-size: 13px;
          vertical-align: middle;
        }

        .pt-table tbody tr:hover {
          background: #fcfbff;
        }

        .pt-person {
          color: #292c43;
          font-weight: 650;
        }

        .pt-subtext {
          display: block;
          margin-top: 5px;
          color: #999bad;
          font-size: 11px;
        }

        .pt-status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 10px;
          border-radius: 30px;
          font-size: 10px;
          font-weight: 750;
          white-space: nowrap;
        }

        .pt-status.booked { color: #5b49bd; background: #f0edff; }
        .pt-status.completed { color: #218354; background: #e9f8ef; }
        .pt-status.cancelled { color: #b64d55; background: #fff0f0; }
        .pt-status.no_show { color: #b47722; background: #fff5e6; }

        .pt-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .pt-action {
          padding: 7px 9px;
          border: 1px solid #e7e6ef;
          border-radius: 7px;
          background: white;
          color: #6255b4;
          font-size: 11px;
          font-weight: 650;
          cursor: pointer;
        }

        .pt-action:hover {
          background: #f5f3ff;
        }

        .pt-action.danger {
          color: #c14e57;
          border-color: #f3d9db;
        }

        .pt-action.danger:hover {
          background: #fff2f2;
        }

        .pt-action:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .pt-empty {
          padding: 48px 15px;
          text-align: center;
          color: #85889a;
        }

        .pt-empty-icon {
          width: 54px;
          height: 54px;
          display: grid;
          place-items: center;
          margin: 0 auto 13px;
          border-radius: 16px;
          background: #f2efff;
          color: #7057e8;
          font-size: 25px;
        }

        .pt-empty strong {
          display: block;
          margin-bottom: 6px;
          color: #34364d;
          font-size: 14px;
        }

        .pt-empty p {
          margin: 0;
          font-size: 12px;
        }

        .pt-count {
          color: #9294a4;
          font-size: 12px;
          margin-left: 5px;
        }

        @media (max-width: 1050px) {
          .pt-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .pt-schedule-overview {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .pt-form-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .pt-page {
            padding-top: 3px;
          }

          .pt-hero {
            padding: 22px 19px;
            border-radius: 14px;
          }

          .pt-hero h2 {
            font-size: 20px;
          }

          .pt-hero p {
            font-size: 12px;
          }

          .pt-hero-icon {
            width: 45px;
            height: 45px;
            font-size: 22px;
          }

          .pt-stats {
            gap: 10px;
          }

          .pt-stat {
            padding: 13px 10px;
            gap: 9px;
          }

          .pt-stat-icon {
            width: 36px;
            height: 36px;
            font-size: 17px;
          }

          .pt-stat-value {
            font-size: 21px;
          }

          .pt-stat-label {
            font-size: 10px;
          }

          .pt-schedule-overview {
            grid-template-columns: 1fr;
            gap: 10px;
          }

          .pt-schedule-card {
            padding: 15px;
          }

          .pt-schedule-icon {
            width: 42px;
            height: 42px;
            font-size: 19px;
          }

          .pt-schedule-value {
            font-size: 23px;
          }

          .pt-panel {
            padding: 16px 13px;
            border-radius: 13px;
          }

          .pt-form-grid {
            grid-template-columns: 1fr;
            gap: 14px;
          }

          .pt-form-footer {
            align-items: stretch;
            flex-direction: column;
          }

          .pt-form-footer button {
            width: 100%;
          }

          .pt-panel-header h3 {
            font-size: 15px;
          }
        }
      `}</style>

      <section className="pt-hero">
        <div>
          <h2>Personal Training</h2>
          <p>Schedule sessions, manage trainers and track client progress.</p>
        </div>
        <div className="pt-hero-icon">🏋</div>
      </section>

      <section className="pt-stats">
        <div className="pt-stat">
          <div className="pt-stat-icon purple">▦</div>
          <div>
            <div className="pt-stat-label">Total Bookings</div>
            <div className="pt-stat-value">{counts.total}</div>
          </div>
        </div>

        <div className="pt-stat">
          <div className="pt-stat-icon blue">◷</div>
          <div>
            <div className="pt-stat-label">Booked Sessions</div>
            <div className="pt-stat-value">{counts.booked}</div>
          </div>
        </div>

        <div className="pt-stat">
          <div className="pt-stat-icon green">✓</div>
          <div>
            <div className="pt-stat-label">Completed</div>
            <div className="pt-stat-value">{counts.completed}</div>
          </div>
        </div>

        <div className="pt-stat">
          <div className="pt-stat-icon orange">↗</div>
          <div>
            <div className="pt-stat-label">Cancelled</div>
            <div className="pt-stat-value">{counts.cancelled}</div>
          </div>
        </div>
      </section>

      <section className="pt-schedule-overview">
        <div className="pt-schedule-card">
          <div className="pt-schedule-icon today">◷</div>
          <div>
            <div className="pt-schedule-label">Today's Sessions</div>
            <div className="pt-schedule-value">{counts.today}</div>
            <div className="pt-schedule-description">
              Sessions remaining today
            </div>
          </div>
        </div>

        <div className="pt-schedule-card">
          <div className="pt-schedule-icon upcoming">▣</div>
          <div>
            <div className="pt-schedule-label">Upcoming Sessions</div>
            <div className="pt-schedule-value">{counts.upcoming}</div>
            <div className="pt-schedule-description">
              Booked for future dates
            </div>
          </div>
        </div>

        <div className="pt-schedule-card">
          <div className="pt-schedule-icon past">✓</div>
          <div>
            <div className="pt-schedule-label">Past Sessions</div>
            <div className="pt-schedule-value">{counts.past}</div>
            <div className="pt-schedule-description">
              Non-cancelled sessions that have ended
            </div>
          </div>
        </div>
      </section>

      {error && <div className="pt-alert error">{error}</div>}
      {success && <div className="pt-alert success">{success}</div>}

      <section className="pt-panel">
        <div className="pt-panel-header">
          <div className="pt-header-left">
            <div className="pt-section-icon">＋</div>
            <div>
              <h3>Create New Booking</h3>
              <p>Assign a client and trainer to a personal training session.</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleCreateBooking}>
          <div className="pt-form-grid">
            <div className="pt-field">
              <label htmlFor="pt-client">Select Client *</label>
              <select
                id="pt-client"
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

            <div className="pt-field">
              <label htmlFor="pt-trainer">Select Trainer *</label>
              <select
                id="pt-trainer"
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

            <div className="pt-field">
              <label htmlFor="pt-date">Session Date *</label>
              <input
                id="pt-date"
                type="date"
                name="date"
                value={form.date}
                min={new Date().toLocaleDateString('en-CA')}
                onChange={updateForm}
                required
              />
            </div>

            <div className="pt-field">
              <label htmlFor="pt-start">Start Time *</label>
              <input
                id="pt-start"
                type="time"
                name="startTime"
                value={form.startTime}
                onChange={updateForm}
                required
              />
            </div>

            <div className="pt-field">
              <label htmlFor="pt-end">End Time *</label>
              <input
                id="pt-end"
                type="time"
                name="endTime"
                value={form.endTime}
                onChange={updateForm}
                required
              />
            </div>

            <div className="pt-field">
              <label htmlFor="pt-notes">Session Notes</label>
              <input
                id="pt-notes"
                type="text"
                name="notes"
                value={form.notes}
                onChange={updateForm}
                placeholder="Add goals or instructions (optional)"
              />
            </div>
          </div>

          <div className="pt-form-footer">
            <span className="pt-form-hint">
              * Required fields. Client must have an active PT membership.
            </span>
            <button
              className="pt-primary-button"
              type="submit"
              disabled={saving}
            >
              {saving ? 'Creating booking...' : '+ Create Booking'}
            </button>
          </div>
        </form>
      </section>

      <section className="pt-panel">
        <div className="pt-panel-header">
          <div className="pt-header-left">
            <div className="pt-section-icon">▤</div>
            <div>
              <h3>Training Sessions</h3>
              <p>View and manage all personal training appointments.</p>
            </div>
          </div>

          <button
            type="button"
            className="pt-refresh-button"
            onClick={() => loadData()}
            disabled={loading}
          >
            {loading ? 'Loading...' : '↻ Refresh'}
          </button>
        </div>

        <div className="pt-filter-row">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              className={`pt-filter ${filter === item.value ? 'active' : ''}`}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
              {item.value === 'ALL' && (
                <span className="pt-count">({bookings.length})</span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="pt-empty">
            <div className="pt-empty-icon">◷</div>
            <strong>Loading sessions...</strong>
            <p>Please wait while bookings are retrieved.</p>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="pt-empty">
            <div className="pt-empty-icon">▤</div>
            <strong>No bookings found</strong>
            <p>There are no sessions in this category yet.</p>
          </div>
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Trainer</th>
                  <th>Session Date</th>
                  <th>Time</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>
                      <span className="pt-person">
                        {booking.clientName || '—'}
                      </span>
                      <span className="pt-subtext">Client</span>
                    </td>

                    <td>
                      <span className="pt-person">
                        {booking.trainerName || '—'}
                      </span>
                      <span className="pt-subtext">Trainer</span>
                    </td>

                    <td>
                      {booking.startAt
                        ? new Date(booking.startAt).toLocaleDateString(
                            'en-IN',
                            {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              timeZone: 'Asia/Kolkata',
                            }
                          )
                        : '—'}
                    </td>

                    <td>
                      {booking.startAt
                        ? new Date(booking.startAt).toLocaleTimeString(
                            'en-IN',
                            {
                              hour: '2-digit',
                              minute: '2-digit',
                              timeZone: 'Asia/Kolkata',
                            }
                          )
                        : '—'}
                      {' – '}
                      {booking.endAt
                        ? new Date(booking.endAt).toLocaleTimeString(
                            'en-IN',
                            {
                              hour: '2-digit',
                              minute: '2-digit',
                              timeZone: 'Asia/Kolkata',
                            }
                          )
                        : '—'}
                    </td>

                    <td>
                      <span
                        className={`pt-status ${(booking.status || '').toLowerCase()}`}
                      >
                        {booking.status?.replace('_', ' ') || 'UNKNOWN'}
                      </span>
                    </td>

                    <td>
                      {booking.status === 'BOOKED' ? (
                        <div className="pt-actions">
                          <button
                            type="button"
                            className="pt-action"
                            disabled={!!actionLoading}
                            onClick={() =>
                              handleAction(booking.id, 'complete')
                            }
                          >
                            {actionLoading === `${booking.id}-complete`
                              ? '...'
                              : 'Complete'}
                          </button>

                          <button
                            type="button"
                            className="pt-action"
                            disabled={!!actionLoading}
                            onClick={() =>
                              handleAction(booking.id, 'no-show')
                            }
                          >
                            {actionLoading === `${booking.id}-no-show`
                              ? '...'
                              : 'No-show'}
                          </button>

                          <button
                            type="button"
                            className="pt-action danger"
                            disabled={!!actionLoading}
                            onClick={() =>
                              handleAction(booking.id, 'cancel')
                            }
                          >
                            {actionLoading === `${booking.id}-cancel`
                              ? '...'
                              : 'Cancel'}
                          </button>
                        </div>
                      ) : (
                        <span className="pt-subtext">
                          No actions available
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default PersonalTrainingPage
