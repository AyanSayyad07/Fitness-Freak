
import { useEffect, useState } from 'react'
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

function YogaPage({ credentials }) {
  const [activeTab, setActiveTab] = useState('Batches')
  const [batches, setBatches] = useState([])
  const [sessions, setSessions] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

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

  async function loadData() {
    setLoading(true)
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
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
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
      instructorId: batchForm.instructorId.trim() || null,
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

      setBatchForm({
        name: '',
        instructorId: '',
        startTime: '07:00',
        endTime: '08:00',
        capacity: 20,
      })
      setEditingBatchId(null)
      await loadData()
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
    setMessage('')
    setError('')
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
      await loadData()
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
      await loadData()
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
        await cancelYogaSession(credentials, sessionId)
        setMessage('Yoga session cancelled.')
      } else {
        await completeYogaSession(credentials, sessionId)
        setMessage('Yoga session marked as completed.')
      }

      await loadData()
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
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to cancel booking.')
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '11px 12px',
    border: '1px solid #dfe3eb',
    borderRadius: '8px',
    fontSize: '14px',
    boxSizing: 'border-box',
  }

  const buttonStyle = {
    padding: '9px 15px',
    border: 'none',
    borderRadius: '8px',
    background: '#7057e8',
    color: 'white',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 600,
  }

  const secondaryButtonStyle = {
    ...buttonStyle,
    background: '#eef0f5',
    color: '#333',
  }

  const panelStyle = {
    background: 'white',
    border: '1px solid #edf0f5',
    borderRadius: '14px',
    padding: '20px',
    marginBottom: '20px',
  }

  const tableStyle = {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px',
  }

  const cellStyle = {
    padding: '13px 10px',
    borderBottom: '1px solid #edf0f5',
    textAlign: 'left',
    whiteSpace: 'nowrap',
  }

  return (
    <div style={{ width: '100%' }}>
      <div style={{ marginBottom: '22px' }}>
        <h2 style={{ margin: '0 0 6px', color: '#202435' }}>
          Yoga Management
        </h2>
        <p style={{ margin: 0, color: '#777', fontSize: '14px' }}>
          Manage yoga batches, sessions and client bookings.
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
          marginBottom: '20px',
        }}
      >
        {['Batches', 'Sessions', 'Bookings'].map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab)
              setError('')
              setMessage('')
            }}
            style={{
              ...buttonStyle,
              background: activeTab === tab ? '#7057e8' : '#eef0f5',
              color: activeTab === tab ? 'white' : '#444',
            }}
          >
            {tab}
          </button>
        ))}

        <button
          onClick={loadData}
          style={{ ...secondaryButtonStyle, marginLeft: 'auto' }}
        >
          Refresh
        </button>
      </div>

      {error && (
        <div
          style={{
            padding: '12px',
            marginBottom: '15px',
            borderRadius: '8px',
            background: '#fff0f0',
            color: '#c0392b',
            fontSize: '14px',
          }}
        >
          {error}
        </div>
      )}

      {message && (
        <div
          style={{
            padding: '12px',
            marginBottom: '15px',
            borderRadius: '8px',
            background: '#edfff3',
            color: '#187a42',
            fontSize: '14px',
          }}
        >
          {message}
        </div>
      )}

      {loading ? (
        <div style={panelStyle}>Loading yoga data...</div>
      ) : (
        <>
          {activeTab === 'Batches' && (
            <>
              <div style={panelStyle}>
                <h3 style={{ marginTop: 0 }}>
                  {editingBatchId ? 'Edit Yoga Batch' : 'Create Yoga Batch'}
                </h3>

                <form onSubmit={handleBatchSubmit}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                      gap: '15px',
                    }}
                  >
                    <label>
                      <span>Batch Name</span>
                      <input
                        style={inputStyle}
                        name="name"
                        value={batchForm.name}
                        onChange={updateBatchField}
                        placeholder="Morning Yoga"
                        required
                      />
                    </label>

                    <label>
                      <span>Instructor ID (optional)</span>
                      <input
                        style={inputStyle}
                        name="instructorId"
                        value={batchForm.instructorId}
                        onChange={updateBatchField}
                        placeholder="Enter staff UUID"
                      />
                    </label>

                    <label>
                      <span>Start Time</span>
                      <input
                        style={inputStyle}
                        type="time"
                        name="startTime"
                        value={batchForm.startTime}
                        onChange={updateBatchField}
                        required
                      />
                    </label>

                    <label>
                      <span>End Time</span>
                      <input
                        style={inputStyle}
                        type="time"
                        name="endTime"
                        value={batchForm.endTime}
                        onChange={updateBatchField}
                        required
                      />
                    </label>

                    <label>
                      <span>Capacity</span>
                      <input
                        style={inputStyle}
                        type="number"
                        name="capacity"
                        min="1"
                        value={batchForm.capacity}
                        onChange={updateBatchField}
                        required
                      />
                    </label>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      gap: '10px',
                      marginTop: '18px',
                    }}
                  >
                    <button type="submit" style={buttonStyle} disabled={saving}>
                      {saving
                        ? 'Saving...'
                        : editingBatchId
                          ? 'Update Batch'
                          : 'Create Batch'}
                    </button>

                    {editingBatchId && (
                      <button
                        type="button"
                        style={secondaryButtonStyle}
                        onClick={() => {
                          setEditingBatchId(null)
                          setBatchForm({
                            name: '',
                            instructorId: '',
                            startTime: '07:00',
                            endTime: '08:00',
                            capacity: 20,
                          })
                        }}
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div style={panelStyle}>
                <h3 style={{ marginTop: 0 }}>Yoga Batches</h3>

                {batches.length === 0 ? (
                  <p style={{ color: '#777' }}>No yoga batches found.</p>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={tableStyle}>
                      <thead>
                        <tr>
                          {['Name', 'Instructor', 'Time', 'Capacity', 'Status', 'Actions'].map(
                            (heading) => (
                              <th key={heading} style={cellStyle}>
                                {heading}
                              </th>
                            )
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {batches.map((batch) => (
                          <tr key={batch.id}>
                            <td style={cellStyle}>{batch.name}</td>
                            <td style={cellStyle}>
                              {batch.instructorName || 'Not assigned'}
                            </td>
                            <td style={cellStyle}>
                              {batch.startTime} - {batch.endTime}
                            </td>
                            <td style={cellStyle}>{batch.capacity}</td>
                            <td style={cellStyle}>
                              {batch.active ? 'Active' : 'Inactive'}
                            </td>
                            <td style={cellStyle}>
                              <div style={{ display: 'flex', gap: '7px' }}>
                                <button
                                  style={secondaryButtonStyle}
                                  onClick={() => handleEditBatch(batch)}
                                >
                                  Edit
                                </button>
                                {batch.active && (
                                  <button
                                    style={{
                                      ...buttonStyle,
                                      background: '#d9534f',
                                    }}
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
              </div>
            </>
          )}

          {activeTab === 'Sessions' && (
            <>
              <div style={panelStyle}>
                <h3 style={{ marginTop: 0 }}>Schedule Yoga Session</h3>

                <form
                  onSubmit={handleSessionSubmit}
                  style={{
                    display: 'flex',
                    gap: '15px',
                    flexWrap: 'wrap',
                    alignItems: 'end',
                  }}
                >
                  <label style={{ flex: '1 1 220px' }}>
                    <span>Select Batch</span>
                    <select
                      style={inputStyle}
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

                  <label style={{ flex: '1 1 180px' }}>
                    <span>Session Date</span>
                    <input
                      style={inputStyle}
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
                    style={buttonStyle}
                    disabled={saving || batches.every((batch) => !batch.active)}
                  >
                    {saving ? 'Scheduling...' : 'Schedule Session'}
                  </button>
                </form>
              </div>

              <div style={panelStyle}>
                <h3 style={{ marginTop: 0 }}>Yoga Sessions</h3>

                {sessions.length === 0 ? (
                  <p style={{ color: '#777' }}>No yoga sessions found.</p>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={tableStyle}>
                      <thead>
                        <tr>
                          {['Batch', 'Date', 'Start', 'End', 'Capacity', 'Status', 'Actions'].map(
                            (heading) => (
                              <th key={heading} style={cellStyle}>
                                {heading}
                              </th>
                            )
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {sessions.map((session) => (
                          <tr key={session.id}>
                            <td style={cellStyle}>{session.batchName}</td>
                            <td style={cellStyle}>
                              {formatDate(session.sessionDate)}
                            </td>
                            <td style={cellStyle}>
                              {formatTime(session.startAt)}
                            </td>
                            <td style={cellStyle}>
                              {formatTime(session.endAt)}
                            </td>
                            <td style={cellStyle}>{session.capacity}</td>
                            <td style={cellStyle}>{session.status}</td>
                            <td style={cellStyle}>
                              {session.status === 'SCHEDULED' && (
                                <div style={{ display: 'flex', gap: '7px' }}>
                                  <button
                                    style={secondaryButtonStyle}
                                    onClick={() =>
                                      handleSessionAction(session.id, 'complete')
                                    }
                                  >
                                    Complete
                                  </button>
                                  <button
                                    style={{
                                      ...buttonStyle,
                                      background: '#d9534f',
                                    }}
                                    onClick={() =>
                                      handleSessionAction(session.id, 'cancel')
                                    }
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
              </div>
            </>
          )}

          {activeTab === 'Bookings' && (
            <div style={panelStyle}>
              <h3 style={{ marginTop: 0 }}>Yoga Bookings</h3>

              {bookings.length === 0 ? (
                <p style={{ color: '#777' }}>No yoga bookings found.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={tableStyle}>
                    <thead>
                      <tr>
                        {['Client', 'Batch', 'Session Date', 'Status', 'Booked At', 'Actions'].map(
                          (heading) => (
                            <th key={heading} style={cellStyle}>
                              {heading}
                            </th>
                          )
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map((booking) => (
                        <tr key={booking.id}>
                          <td style={cellStyle}>{booking.clientName}</td>
                          <td style={cellStyle}>{booking.batchName}</td>
                          <td style={cellStyle}>
                            {formatDate(booking.sessionDate)}
                          </td>
                          <td style={cellStyle}>{booking.status}</td>
                          <td style={cellStyle}>
                            {formatDate(booking.bookedAt)}
                          </td>
                          <td style={cellStyle}>
                            {booking.status === 'CONFIRMED' && (
                              <button
                                style={{
                                  ...buttonStyle,
                                  background: '#d9534f',
                                }}
                                onClick={() => handleCancelBooking(booking.id)}
                              >
                                Cancel Booking
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default YogaPage
