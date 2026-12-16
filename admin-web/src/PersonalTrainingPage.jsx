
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

function formatDateTime(value) {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function PersonalTrainingPage({ credentials }) {
  const [bookings, setBookings] = useState([])
  const [clients, setClients] = useState([])
  const [staff, setStaff] = useState([])
  const [filter, setFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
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

  async function loadData() {
    setLoading(true)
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
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [credentials])

  function updateForm(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    })
  }

  async function handleCreateBooking(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)

    try {
      if (new Date(`${form.date}T${form.startTime}`) <= new Date()) {
        throw new Error('Booking must be scheduled in the future.')
      }

      const bookingData = {
        clientId: form.clientId,
        trainerId: form.trainerId,
        startAt: new Date(`${form.date}T${form.startTime}`).toISOString(),
        endAt: new Date(`${form.date}T${form.endTime}`).toISOString(),
        notes: form.notes.trim(),
      }

      await createPersonalTrainingBooking(credentials, bookingData)

      setSuccess('Personal Training booking created successfully.')
      setForm({
        clientId: '',
        trainerId: '',
        date: '',
        startTime: '',
        endTime: '',
        notes: '',
      })

      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to create booking.')
    } finally {
      setSaving(false)
    }
  }

  async function handleAction(id, action) {
    setError('')
    setSuccess('')

    try {
      if (action === 'cancel') {
        await cancelPersonalTrainingBooking(credentials, id)
      } else if (action === 'complete') {
        await completePersonalTrainingBooking(credentials, id)
      } else if (action === 'no-show') {
        await markPersonalTrainingNoShow(credentials, id)
      }

      setSuccess('Booking updated successfully.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to update booking.')
    }
  }

  const filteredBookings =
    filter === 'ALL'
      ? bookings
      : bookings.filter((booking) => booking.status === filter)

  const counts = {
    total: bookings.length,
    booked: bookings.filter((b) => b.status === 'BOOKED').length,
    completed: bookings.filter((b) => b.status === 'COMPLETED').length,
    cancelled: bookings.filter((b) => b.status === 'CANCELLED').length,
  }

  return (
    <div className="page-container">
      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Bookings</div>
          <div className="stat-value">{counts.total}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Booked</div>
          <div className="stat-value">{counts.booked}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{counts.completed}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Cancelled</div>
          <div className="stat-value">{counts.cancelled}</div>
        </div>
      </section>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Create Personal Training Booking</h3>
            <p>Schedule an individual training session.</p>
          </div>
        </div>

        <form onSubmit={handleCreateBooking} className="form-grid">
          <div className="form-group">
            <label>Client</label>
            <select
              name="clientId"
              value={form.clientId}
              onChange={updateForm}
              required
            >
              <option value="">Select client</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.fullName}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Trainer</label>
            <select
              name="trainerId"
              value={form.trainerId}
              onChange={updateForm}
              required
            >
              <option value="">Select trainer</option>
              {staff.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.fullName}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Date</label>
            <input
              type="date"
              name="date"
              value={form.date}
              onChange={updateForm}
              required
            />
          </div>

          <div className="form-group">
            <label>Start Time</label>
            <input
              type="time"
              name="startTime"
              value={form.startTime}
              onChange={updateForm}
              required
            />
          </div>

          <div className="form-group">
            <label>End Time</label>
            <input
              type="time"
              name="endTime"
              value={form.endTime}
              onChange={updateForm}
              required
            />
          </div>

          <div className="form-group">
            <label>Notes</label>
            <input
              type="text"
              name="notes"
              value={form.notes}
              onChange={updateForm}
              placeholder="Optional notes"
            />
          </div>

          <div className="form-actions">
            <button type="submit" disabled={saving}>
              {saving ? 'Creating...' : 'Create Booking'}
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Personal Training Bookings</h3>
            <p>Manage all individual training sessions.</p>
          </div>

          <button className="view-button" onClick={loadData}>
            Refresh
          </button>
        </div>

        <div className="filter-row">
          {['ALL', 'BOOKED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'].map(
            (status) => (
              <button
                key={status}
                type="button"
                className={filter === status ? 'filter-button active' : 'filter-button'}
                onClick={() => setFilter(status)}
              >
                {status.replace('_', ' ')}
              </button>
            )
          )}
        </div>

        {loading ? (
          <p>Loading bookings...</p>
        ) : filteredBookings.length === 0 ? (
          <div className="empty-state">
            <strong>No bookings found</strong>
            <p>Personal Training bookings will appear here.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Trainer</th>
                  <th>Date & Time</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>{booking.clientName}</td>
                    <td>{booking.trainerName}</td>
                    <td>
                      {formatDateTime(booking.startAt)}
                      <br />
                      <small>To {formatDateTime(booking.endAt)}</small>
                    </td>
                    <td>
                      <span className={`status-badge ${booking.status.toLowerCase()}`}>
                        {booking.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      {booking.status === 'BOOKED' && (
                        <div className="table-actions">
                          <button
                            type="button"
                            onClick={() => handleAction(booking.id, 'complete')}
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(booking.id, 'no-show')}
                          >
                            No-show
                          </button>
                          <button
                            type="button"
                            className="danger-button"
                            onClick={() => handleAction(booking.id, 'cancel')}
                          >
                            Cancel
                          </button>
                        </div>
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
