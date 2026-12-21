
import { useEffect, useMemo, useState } from 'react'
import {
  getAttendance,
  getActiveAttendance,
  getClients,
  checkInClient,
  checkOutClient,
} from './services/api'

function formatDateTime(value) {
  if (!value) return '—'

  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function AttendancePage({ credentials }) {
  const [attendance, setAttendance] = useState([])
  const [activeVisits, setActiveVisits] = useState([])
  const [clients, setClients] = useState([])
  const [search, setSearch] = useState('')
  const [checkInSearch, setCheckInSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedClient, setSelectedClient] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadData() {
    setLoading(true)
    setError('')

    try {
      const [attendanceData, activeData, clientData] = await Promise.all([
        getAttendance(credentials),
        getActiveAttendance(credentials),
        getClients(credentials),
      ])

      setAttendance(attendanceData || [])
      setActiveVisits(activeData || [])
      setClients(
        (clientData || []).filter(
          (client) => client.status === 'ACTIVE'
        )
      )
    } catch (err) {
      setError(err.message || 'Unable to load attendance records.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  async function handleCheckIn(event) {
    event.preventDefault()

    if (!selectedClient) {
      setError('Please select a client.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await checkInClient(credentials, selectedClient, notes.trim())

      setSuccess('Client checked in successfully.')
      setSelectedClient('')
      setCheckInSearch('')
      setNotes('')

      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to check in client.')
    } finally {
      setSaving(false)
    }
  }

  async function handleCheckOut(client) {
    const confirmed = window.confirm(
      `Check out ${client.clientName}?`
    )

    if (!confirmed) return

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await checkOutClient(credentials, client.clientId)

      setSuccess(`${client.clientName} checked out successfully.`)
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to check out client.')
    } finally {
      setSaving(false)
    }
  }

  const activeClientIds = new Set(
    activeVisits.map((visit) => String(visit.clientId))
  )

  const eligibleClients = clients.filter(
    (client) => !activeClientIds.has(String(client.id))
  )

  const filteredEligibleClients = useMemo(() => {
    const searchText = checkInSearch.trim().toLowerCase()

    if (!searchText) return []

    return eligibleClients.filter(
      (client) =>
        (client.fullName || '').toLowerCase().includes(searchText) ||
        (client.email || '').toLowerCase().includes(searchText)
    )
  }, [eligibleClients, checkInSearch])

  const filteredAttendance = useMemo(() => {
    const searchText = search.trim().toLowerCase()

    return attendance.filter((record) => {
      const matchesSearch =
        (record.clientName || '').toLowerCase().includes(searchText) ||
        (record.membershipPlanName || '').toLowerCase().includes(searchText) ||
        (record.checkedInByName || '').toLowerCase().includes(searchText)

      const isActive = !record.checkOutAt

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && isActive) ||
        (statusFilter === 'COMPLETED' && !isActive)

      return matchesSearch && matchesStatus
    })
  }, [attendance, search, statusFilter])

  const completedVisits = attendance.filter(
    (record) => record.checkOutAt
  ).length

  return (
    <section className="attendance-modern">
      <div className="attendance-page-header">
        <div>
          <span className="attendance-eyebrow">STUDIO ACTIVITY</span>
          <h2>Attendance</h2>
          <p>Manage client check-ins, monitor active visits and review attendance history.</p>
        </div>

        <button
          className="attendance-refresh-button"
          onClick={loadData}
          disabled={loading || saving}
        >
          <span>↻</span> Refresh
        </button>
      </div>

      {error && (
        <div className="attendance-alert attendance-alert-error">
          <span>!</span>
          {error}
        </div>
      )}

      {success && (
        <div className="attendance-alert attendance-alert-success">
          <span>✓</span>
          {success}
        </div>
      )}

      <section className="attendance-stats-grid">
        <div className="attendance-stat-card">
          <div className="attendance-stat-top">
            <span className="attendance-stat-icon attendance-purple">◷</span>
            <span className="attendance-stat-caption">ALL RECORDS</span>
          </div>
          <strong>{attendance.length}</strong>
          <span className="attendance-stat-label">Total Visits</span>
          <p>Recorded attendance entries</p>
        </div>

        <div className="attendance-stat-card">
          <div className="attendance-stat-top">
            <span className="attendance-stat-icon attendance-green">✓</span>
            <span className="attendance-stat-caption">LIVE ACTIVITY</span>
          </div>
          <strong>{activeVisits.length}</strong>
          <span className="attendance-stat-label">Currently Inside</span>
          <p>Clients currently at the studio</p>
        </div>

        <div className="attendance-stat-card">
          <div className="attendance-stat-top">
            <span className="attendance-stat-icon attendance-blue">↗</span>
            <span className="attendance-stat-caption">CHECKED OUT</span>
          </div>
          <strong>{completedVisits}</strong>
          <span className="attendance-stat-label">Completed Visits</span>
          <p>Visits with completed check-out</p>
        </div>
      </section>

      <section className="attendance-panel attendance-checkin-panel">
        <div className="attendance-panel-heading">
          <div>
            <span className="attendance-section-kicker">QUICK ACTION</span>
            <h3>Client Check-In</h3>
            <p>Find an active client and record their arrival.</p>
          </div>
          <span className="attendance-heading-icon">＋</span>
        </div>

        <form className="attendance-checkin-form" onSubmit={handleCheckIn}>
          <div className="attendance-field attendance-client-search-field">
            <label htmlFor="attendance-client-search">Search Client</label>
            <input
              id="attendance-client-search"
              type="search"
              value={checkInSearch}
              onChange={(event) => {
                setCheckInSearch(event.target.value)
                setSelectedClient('')
              }}
              placeholder="Enter client name or email..."
              autoComplete="off"
            />

            {checkInSearch.trim() && !selectedClient && (
              <div className="attendance-client-results">
                {filteredEligibleClients.length > 0 ? (
                  filteredEligibleClients.map((client) => (
                    <button
                      key={client.id}
                      type="button"
                      className="attendance-client-result"
                      onClick={() => {
                        setSelectedClient(String(client.id))
                        setCheckInSearch(client.fullName)
                      }}
                    >
                      <span className="attendance-client-avatar">
                        {(client.fullName || '?').charAt(0).toUpperCase()}
                      </span>
                      <span className="attendance-client-result-details">
                        <strong>{client.fullName}</strong>
                        <small>{client.email}</small>
                      </span>
                      <span className="attendance-select-indicator">Select</span>
                    </button>
                  ))
                ) : (
                  <div className="attendance-no-results">
                    No matching available clients found.
                  </div>
                )}
              </div>
            )}

            {selectedClient && (
              <div className="attendance-selected-client">
                <span>✓</span>
                Selected: {checkInSearch}
              </div>
            )}
          </div>

          <div className="attendance-field">
            <label htmlFor="attendance-notes">Notes <span>(Optional)</span></label>
            <input
              id="attendance-notes"
              type="text"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add attendance notes..."
              maxLength="2000"
            />
          </div>

          <button
            type="submit"
            className="attendance-checkin-button"
            disabled={saving || loading || !selectedClient}
          >
            {saving ? 'Processing...' : '✓ Check In Client'}
          </button>
        </form>

        {eligibleClients.length === 0 && !loading && (
          <p className="attendance-info-message">
            All active clients are currently checked in, or no active clients are available.
          </p>
        )}
      </section>

      <section className="attendance-panel">
        <div className="attendance-panel-heading">
          <div>
            <span className="attendance-section-kicker">LIVE STATUS</span>
            <h3>Currently Inside</h3>
            <p>Clients who have checked in but not checked out.</p>
          </div>

          <span className="attendance-live-count">
            <span></span>
            {activeVisits.length} Inside
          </span>
        </div>

        {loading ? (
          <div className="attendance-empty-state">
            <p>Loading active visits...</p>
          </div>
        ) : activeVisits.length === 0 ? (
          <div className="attendance-empty-state">
            <span className="attendance-empty-symbol">✓</span>
            <strong>No active visits</strong>
            <p>There are currently no clients checked in at the studio.</p>
          </div>
        ) : (
          <div className="attendance-table-wrapper">
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>CLIENT</th>
                  <th>MEMBERSHIP</th>
                  <th>CHECK-IN TIME</th>
                  <th>CHECKED IN BY</th>
                  <th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {activeVisits.map((visit) => (
                  <tr key={visit.id}>
                    <td>
                      <strong className="attendance-client-name">
                        {visit.clientName}
                      </strong>
                    </td>
                    <td>{visit.membershipPlanName || '—'}</td>
                    <td>{formatDateTime(visit.checkInAt)}</td>
                    <td>{visit.checkedInByName || '—'}</td>
                    <td>
                      <button
                        className="attendance-checkout-button"
                        onClick={() => handleCheckOut(visit)}
                        disabled={saving}
                      >
                        Check Out
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="attendance-panel attendance-history-panel">
        <div className="attendance-panel-heading attendance-history-heading">
          <div>
            <span className="attendance-section-kicker">VISIT RECORDS</span>
            <h3>Attendance History</h3>
            <p>Review previous and currently active gym visits.</p>
          </div>
          <span className="attendance-history-total">
            {filteredAttendance.length} Records
          </span>
        </div>

        <div className="attendance-history-controls">
          <div className="attendance-history-search">
            <span>⌕</span>
            <input
              type="search"
              placeholder="Search client, membership or staff..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="attendance-filter-row">
            <button
              className={statusFilter === 'ALL' ? 'selected' : ''}
              onClick={() => setStatusFilter('ALL')}
            >
              All <span>{attendance.length}</span>
            </button>
            <button
              className={statusFilter === 'ACTIVE' ? 'selected' : ''}
              onClick={() => setStatusFilter('ACTIVE')}
            >
              Inside <span>{activeVisits.length}</span>
            </button>
            <button
              className={statusFilter === 'COMPLETED' ? 'selected' : ''}
              onClick={() => setStatusFilter('COMPLETED')}
            >
              Completed <span>{completedVisits}</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="attendance-empty-state">
            <p>Loading attendance history...</p>
          </div>
        ) : filteredAttendance.length === 0 ? (
          <div className="attendance-empty-state">
            <span className="attendance-empty-symbol">⌕</span>
            <strong>No matching attendance records</strong>
            <p>Try changing your search or selecting another filter.</p>
          </div>
        ) : (
          <div className="attendance-table-wrapper">
            <table className="attendance-table attendance-history-table">
              <thead>
                <tr>
                  <th>CLIENT</th>
                  <th>MEMBERSHIP</th>
                  <th>CHECK-IN</th>
                  <th>CHECK-OUT</th>
                  <th>CHECKED IN BY</th>
                  <th>CHECKED OUT BY</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttendance.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <strong className="attendance-client-name">
                        {record.clientName}
                      </strong>
                    </td>
                    <td>{record.membershipPlanName || '—'}</td>
                    <td>{formatDateTime(record.checkInAt)}</td>
                    <td>{formatDateTime(record.checkOutAt)}</td>
                    <td>{record.checkedInByName || '—'}</td>
                    <td>{record.checkedOutByName || '—'}</td>
                    <td>
                      <span
                        className={`attendance-status ${
                          record.checkOutAt ? 'completed' : 'inside'
                        }`}
                      >
                        <span></span>
                        {record.checkOutAt ? 'Completed' : 'Inside'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  )
}

export default AttendancePage
