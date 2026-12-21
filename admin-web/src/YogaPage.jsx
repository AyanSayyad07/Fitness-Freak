
import { useEffect, useMemo, useState } from 'react'
import {
  getYogaBatches,
  createYogaBatch,
  updateYogaBatch,
  deactivateYogaBatch,
  getYogaSessions,
  createYogaSession,
  cancelYogaSession,
  completeYogaSession,
  getYogaBookings,
  cancelYogaBooking,
  getStaff,
} from './services/api'

function getToday() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDate(value) {
  if (!value) return '-'
  return new Date(value).toLocaleDateString('en-IN')
}

function formatTime(value) {
  if (!value) return '-'
  return new Date(value).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function StatusBadge({ status }) {
  const value = String(status || 'UNKNOWN').toUpperCase()
  let className = 'yoga-status-neutral'

  if (['ACTIVE', 'SCHEDULED', 'CONFIRMED', 'COMPLETED'].includes(value)) {
    className = value === 'COMPLETED'
      ? 'yoga-status-completed'
      : 'yoga-status-active'
  } else if (['INACTIVE', 'CANCELLED', 'CANCELED'].includes(value)) {
    className = 'yoga-status-inactive'
  }

  return <span className={`yoga-status ${className}`}>{value}</span>
}

function YogaPage({ credentials }) {
  const [activeTab, setActiveTab] = useState('Batches')
  const [batches, setBatches] = useState([])
  const [sessions, setSessions] = useState([])
  const [bookings, setBookings] = useState([])
  const [staff, setStaff] = useState([])
  const [staffLoading, setStaffLoading] = useState(true)
  const [staffError, setStaffError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')

  const [batchForm, setBatchForm] = useState({
    name: '',
    instructorId: '',
    startTime: '07:00',
    endTime: '08:00',
    capacity: 20,
  })

  const [editingBatchId, setEditingBatchId] = useState(null)

  const [sessionForm, setSessionForm] = useState({
    batchId: '',
    sessionDate: getToday(),
  })

  async function loadData(showLoader = true) {
    if (showLoader) setLoading(true)
    setError('')

    try {
      const [batchData, sessionData, bookingData] = await Promise.all([
        getYogaBatches(credentials),
        getYogaSessions(credentials),
        getYogaBookings(credentials),
      ])

      setBatches(Array.isArray(batchData) ? batchData : [])
      setSessions(Array.isArray(sessionData) ? sessionData : [])
      setBookings(Array.isArray(bookingData) ? bookingData : [])
    } catch (err) {
      setError(err.message || 'Unable to load yoga data.')
    } finally {
      if (showLoader) setLoading(false)
    }
  }

  async function loadStaff() {
    setStaffLoading(true)
    setStaffError('')

    try {
      const data = await getStaff(credentials)
      setStaff(Array.isArray(data) ? data : [])
    } catch (err) {
      setStaff([])
      setStaffError(
        'Staff list is available to the OWNER account only. You can still manage existing batches.'
      )
    } finally {
      setStaffLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    loadStaff()
  }, [credentials])

  function updateBatchField(event) {
    const { name, value } = event.target
    setBatchForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function handleBatchSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    const batchData = {
      name: batchForm.name.trim(),
      instructorId: batchForm.instructorId || null,
      startTime: batchForm.startTime,
      endTime: batchForm.endTime,
      capacity: Number(batchForm.capacity),
    }

    try {
      if (editingBatchId) {
        await updateYogaBatch(credentials, editingBatchId, batchData)
        setMessage('Yoga batch updated successfully.')
      } else {
        await createYogaBatch(credentials, batchData)
        setMessage('Yoga batch created successfully.')
      }

      resetBatchForm()
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to save yoga batch.')
    } finally {
      setSaving(false)
    }
  }

  function handleEditBatch(batch) {
    setEditingBatchId(batch.id)
    setBatchForm({
      name: batch.name || '',
      instructorId: batch.instructorId || '',
      startTime: batch.startTime || '07:00',
      endTime: batch.endTime || '08:00',
      capacity: batch.capacity || 20,
    })
    setActiveTab('Batches')
    setSearch('')
    setMessage('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function resetBatchForm() {
    setEditingBatchId(null)
    setBatchForm({
      name: '',
      instructorId: '',
      startTime: '07:00',
      endTime: '08:00',
      capacity: 20,
    })
  }

  async function handleDeactivateBatch(batchId) {
    if (!window.confirm('Are you sure you want to deactivate this batch?')) {
      return
    }

    setError('')
    setMessage('')

    try {
      await deactivateYogaBatch(credentials, batchId)
      setMessage('Yoga batch deactivated successfully.')
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to deactivate batch.')
    }
  }

  async function handleSessionSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      await createYogaSession(credentials, sessionForm)
      setMessage('Yoga session scheduled successfully.')
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to schedule session.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSessionAction(sessionId, action) {
    setError('')
    setMessage('')

    try {
      if (action === 'cancel') {
        if (!window.confirm('Are you sure you want to cancel this session?')) {
          return
        }
        await cancelYogaSession(credentials, sessionId)
        setMessage('Yoga session cancelled.')
      } else {
        await completeYogaSession(credentials, sessionId)
        setMessage('Yoga session marked as completed.')
      }

      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to update session.')
    }
  }

  async function handleCancelBooking(bookingId) {
    if (!window.confirm('Are you sure you want to cancel this booking?')) {
      return
    }

    setError('')
    setMessage('')

    try {
      await cancelYogaBooking(credentials, bookingId)
      setMessage('Yoga booking cancelled successfully.')
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to cancel booking.')
    }
  }

  const activeStaff = staff.filter(
    (member) => String(member.status || '').toUpperCase() === 'ACTIVE'
  )

  const selectedBatch = batches.find(
    (batch) => batch.id === editingBatchId
  )

  const selectedInstructorMissing = (
    batchForm.instructorId &&
    !activeStaff.some((member) => member.id === batchForm.instructorId)
  )

  const activeBatches = batches.filter((batch) => batch.active).length
  const scheduledSessions = sessions.filter(
    (session) => session.status === 'SCHEDULED'
  ).length
  const confirmedBookings = bookings.filter(
    (booking) => booking.status === 'CONFIRMED'
  ).length

  const filteredBatches = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return batches

    return batches.filter((batch) =>
      [
        batch.name,
        batch.instructorName,
        batch.startTime,
        batch.endTime,
        batch.active ? 'active' : 'inactive',
      ].some((value) => String(value || '').toLowerCase().includes(query))
    )
  }, [batches, search])

  const filteredSessions = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return sessions

    return sessions.filter((session) =>
      [
        session.batchName,
        session.sessionDate,
        session.status,
        session.startAt,
        session.endAt,
      ].some((value) => String(value || '').toLowerCase().includes(query))
    )
  }, [sessions, search])

  const filteredBookings = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return bookings

    return bookings.filter((booking) =>
      [
        booking.clientName,
        booking.batchName,
        booking.sessionDate,
        booking.status,
        booking.bookedAt,
      ].some((value) => String(value || '').toLowerCase().includes(query))
    )
  }, [bookings, search])

  function changeTab(tab) {
    setActiveTab(tab)
    setSearch('')
    setError('')
    setMessage('')
  }

  return (
    <div className="yoga-modern">
      <div className="yoga-page-header">
        <div>
          <span className="yoga-eyebrow">STUDIO MANAGEMENT</span>
          <h2>Yoga Management</h2>
          <p>Manage your yoga batches, class schedules and client bookings.</p>
        </div>

        <button
          type="button"
          className="yoga-refresh-button"
          onClick={() => {
            loadData()
            loadStaff()
          }}
          disabled={loading}
        >
          <span className="yoga-refresh-icon">↻</span>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="yoga-stats-grid">
        <div className="yoga-stat-card">
          <div className="yoga-stat-icon purple">▦</div>
          <div>
            <span>Total Batches</span>
            <strong>{batches.length}</strong>
            <small>{activeBatches} active batches</small>
          </div>
        </div>

        <div className="yoga-stat-card">
          <div className="yoga-stat-icon blue">◷</div>
          <div>
            <span>Scheduled Sessions</span>
            <strong>{scheduledSessions}</strong>
            <small>Awaiting completion</small>
          </div>
        </div>

        <div className="yoga-stat-card">
          <div className="yoga-stat-icon green">♧</div>
          <div>
            <span>Confirmed Bookings</span>
            <strong>{confirmedBookings}</strong>
            <small>Active client bookings</small>
          </div>
        </div>
      </div>

      <div className="yoga-tabs">
        {['Batches', 'Sessions', 'Bookings'].map((tab) => (
          <button
            type="button"
            key={tab}
            className={`yoga-tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => changeTab(tab)}
          >
            {tab}
            <span>
              {tab === 'Batches'
                ? batches.length
                : tab === 'Sessions'
                  ? sessions.length
                  : bookings.length}
            </span>
          </button>
        ))}
      </div>

      {error && <div className="yoga-alert yoga-alert-error">{error}</div>}
      {message && <div className="yoga-alert yoga-alert-success">{message}</div>}

      {loading ? (
        <div className="yoga-empty-state">Loading yoga data...</div>
      ) : (
        <>
          {activeTab === 'Batches' && (
            <>
              <section className="yoga-panel">
                <div className="yoga-panel-heading">
                  <div>
                    <h3>{editingBatchId ? 'Edit Yoga Batch' : 'Create Yoga Batch'}</h3>
                    <p>
                      {editingBatchId
                        ? 'Update the selected batch details.'
                        : 'Add a new yoga class batch to your studio.'}
                    </p>
                  </div>
                  {editingBatchId && (
                    <span className="yoga-edit-label">EDITING</span>
                  )}
                </div>

                <form onSubmit={handleBatchSubmit}>
                  <div className="yoga-form-grid">
                    <label className="yoga-field">
                      <span>Batch Name</span>
                      <input
                        name="name"
                        value={batchForm.name}
                        onChange={updateBatchField}
                        placeholder="e.g. Morning Yoga"
                        required
                      />
                    </label>

                    <label className="yoga-field">
                      <span>Instructor</span>
                      <select
                        name="instructorId"
                        value={batchForm.instructorId}
                        onChange={updateBatchField}
                        disabled={staffLoading || activeStaff.length === 0}
                      >
                        <option value="">No instructor assigned</option>

                        {selectedInstructorMissing && (
                          <option value={batchForm.instructorId}>
                            {selectedBatch?.instructorName || 'Previously assigned instructor'}
                          </option>
                        )}

                        {activeStaff.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.fullName}
                          </option>
                        ))}
                      </select>

                      {staffLoading && (
                        <small>Loading instructors...</small>
                      )}

                      {!staffLoading && staffError && (
                        <small>{staffError}</small>
                      )}

                      {!staffLoading && !staffError && activeStaff.length === 0 && (
                        <small>No active staff members found. Add staff first.</small>
                      )}
                    </label>

                    <label className="yoga-field">
                      <span>Start Time</span>
                      <input
                        type="time"
                        name="startTime"
                        value={batchForm.startTime}
                        onChange={updateBatchField}
                        required
                      />
                    </label>

                    <label className="yoga-field">
                      <span>End Time</span>
                      <input
                        type="time"
                        name="endTime"
                        value={batchForm.endTime}
                        onChange={updateBatchField}
                        required
                      />
                    </label>

                    <label className="yoga-field">
                      <span>Class Capacity</span>
                      <input
                        type="number"
                        name="capacity"
                        min="1"
                        value={batchForm.capacity}
                        onChange={updateBatchField}
                        required
                      />
                    </label>
                  </div>

                  <div className="yoga-form-actions">
                    <button
                      type="submit"
                      className="yoga-primary-button"
                      disabled={saving}
                    >
                      {saving
                        ? 'Saving...'
                        : editingBatchId
                          ? 'Save Changes'
                          : '+ Create Batch'}
                    </button>

                    {editingBatchId && (
                      <button
                        type="button"
                        className="yoga-secondary-button"
                        onClick={resetBatchForm}
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>
              </section>

              <section className="yoga-panel">
                <div className="yoga-panel-heading yoga-list-heading">
                  <div>
                    <h3>Yoga Batches</h3>
                    <p>View and manage all your studio batches.</p>
                  </div>
                  <input
                    className="yoga-search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search batches..."
                  />
                </div>

                {filteredBatches.length === 0 ? (
                  <div className="yoga-empty-state">
                    {batches.length === 0
                      ? 'No yoga batches found. Create your first batch above.'
                      : 'No batches match your search.'}
                  </div>
                ) : (
                  <div className="yoga-table-wrap">
                    <table className="yoga-table">
                      <thead>
                        <tr>
                          <th>Batch Name</th>
                          <th>Instructor</th>
                          <th>Class Time</th>
                          <th>Capacity</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredBatches.map((batch) => (
                          <tr key={batch.id}>
                            <td className="yoga-main-cell">{batch.name}</td>
                            <td>{batch.instructorName || 'Not assigned'}</td>
                            <td>{batch.startTime} – {batch.endTime}</td>
                            <td>{batch.capacity} people</td>
                            <td>
                              <StatusBadge status={batch.active ? 'ACTIVE' : 'INACTIVE'} />
                            </td>
                            <td>
                              <div className="yoga-action-group">
                                <button
                                  type="button"
                                  className="yoga-small-button"
                                  onClick={() => handleEditBatch(batch)}
                                >
                                  Edit
                                </button>
                                {batch.active && (
                                  <button
                                    type="button"
                                    className="yoga-small-button danger"
                                    onClick={() => handleDeactivateBatch(batch.id)}
                                  >
                                    Deactivate
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {activeTab === 'Sessions' && (
            <>
              <section className="yoga-panel">
                <div className="yoga-panel-heading">
                  <div>
                    <h3>Schedule Yoga Session</h3>
                    <p>Create a session for one of your active batches.</p>
                  </div>
                </div>

                <form className="yoga-session-form" onSubmit={handleSessionSubmit}>
                  <label className="yoga-field">
                    <span>Select Batch</span>
                    <select
                      value={sessionForm.batchId}
                      onChange={(event) =>
                        setSessionForm({
                          ...sessionForm,
                          batchId: event.target.value,
                        })
                      }
                      required
                    >
                      <option value="">Select a batch</option>
                      {batches
                        .filter((batch) => batch.active)
                        .map((batch) => (
                          <option key={batch.id} value={batch.id}>
                            {batch.name} ({batch.startTime})
                          </option>
                        ))}
                    </select>
                  </label>

                  <label className="yoga-field">
                    <span>Session Date</span>
                    <input
                      type="date"
                      min={getToday()}
                      value={sessionForm.sessionDate}
                      onChange={(event) =>
                        setSessionForm({
                          ...sessionForm,
                          sessionDate: event.target.value,
                        })
                      }
                      required
                    />
                  </label>

                  <button
                    type="submit"
                    className="yoga-primary-button yoga-schedule-button"
                    disabled={saving || !batches.some((batch) => batch.active)}
                  >
                    {saving ? 'Scheduling...' : '+ Schedule Session'}
                  </button>
                </form>

                {!batches.some((batch) => batch.active) && (
                  <p className="yoga-helper-text">
                    Create an active batch before scheduling a session.
                  </p>
                )}
              </section>

              <section className="yoga-panel">
                <div className="yoga-panel-heading yoga-list-heading">
                  <div>
                    <h3>Yoga Sessions</h3>
                    <p>Track scheduled, completed and cancelled classes.</p>
                  </div>
                  <input
                    className="yoga-search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search sessions..."
                  />
                </div>

                {filteredSessions.length === 0 ? (
                  <div className="yoga-empty-state">
                    {sessions.length === 0
                      ? 'No yoga sessions found.'
                      : 'No sessions match your search.'}
                  </div>
                ) : (
                  <div className="yoga-table-wrap">
                    <table className="yoga-table">
                      <thead>
                        <tr>
                          <th>Batch</th>
                          <th>Session Date</th>
                          <th>Start</th>
                          <th>End</th>
                          <th>Capacity</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredSessions.map((session) => (
                          <tr key={session.id}>
                            <td className="yoga-main-cell">{session.batchName}</td>
                            <td>{formatDate(session.sessionDate)}</td>
                            <td>{formatTime(session.startAt)}</td>
                            <td>{formatTime(session.endAt)}</td>
                            <td>{session.capacity}</td>
                            <td><StatusBadge status={session.status} /></td>
                            <td>
                              {session.status === 'SCHEDULED' ? (
                                <div className="yoga-action-group">
                                  <button
                                    type="button"
                                    className="yoga-small-button"
                                    onClick={() => handleSessionAction(session.id, 'complete')}
                                  >
                                    Complete
                                  </button>
                                  <button
                                    type="button"
                                    className="yoga-small-button danger"
                                    onClick={() => handleSessionAction(session.id, 'cancel')}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <span className="yoga-no-action">No actions</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {activeTab === 'Bookings' && (
            <section className="yoga-panel">
              <div className="yoga-panel-heading yoga-list-heading">
                <div>
                  <h3>Yoga Bookings</h3>
                  <p>View client bookings and manage their booking status.</p>
                </div>
                <input
                  className="yoga-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search client or batch..."
                />
              </div>

              {filteredBookings.length === 0 ? (
                <div className="yoga-empty-state">
                  {bookings.length === 0
                    ? 'No yoga bookings found.'
                    : 'No bookings match your search.'}
                </div>
              ) : (
                <div className="yoga-table-wrap">
                  <table className="yoga-table">
                    <thead>
                      <tr>
                        <th>Client</th>
                        <th>Batch</th>
                        <th>Session Date</th>
                        <th>Status</th>
                        <th>Booked At</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBookings.map((booking) => (
                        <tr key={booking.id}>
                          <td className="yoga-main-cell">{booking.clientName}</td>
                          <td>{booking.batchName}</td>
                          <td>{formatDate(booking.sessionDate)}</td>
                          <td><StatusBadge status={booking.status} /></td>
                          <td>{formatDate(booking.bookedAt)}</td>
                          <td>
                            {booking.status === 'CONFIRMED' ? (
                              <button
                                type="button"
                                className="yoga-small-button danger"
                                onClick={() => handleCancelBooking(booking.id)}
                              >
                                Cancel Booking
                              </button>
                            ) : (
                              <span className="yoga-no-action">No actions</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  )
}

export default YogaPage
