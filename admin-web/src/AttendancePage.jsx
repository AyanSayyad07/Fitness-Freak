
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
    const searchText = search.toLowerCase()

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
    <section className="clients-page attendance-page">

      <div className="clients-toolbar">
        <div>
          <h2>Attendance Management</h2>
          <p>Manage gym check-ins, check-outs and attendance history.</p>
        </div>

        <button className="add-client-button" onClick={loadData}>
          ↻ Refresh
        </button>
      </div>

      {error && <div className="clients-error">{error}</div>}
      {success && <div className="clients-success">{success}</div>}

      <div className="stats-grid attendance-stats">

        <div className="stat-card">
          <div className="stat-icon purple">◷</div>
          <div className="stat-label">Total Visits</div>
          <div className="stat-value">{attendance.length}</div>
          <div className="stat-change">Recorded attendance entries</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">✓</div>
          <div className="stat-label">Currently Inside</div>
          <div className="stat-value">{activeVisits.length}</div>
          <div className="stat-change">Active gym visits</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">↗</div>
          <div className="stat-label">Completed Visits</div>
          <div className="stat-value">{completedVisits}</div>
          <div className="stat-change">Checked-out visits</div>
        </div>

      </div>

      {/* CLIENT CHECK-IN */}

      <div className="panel attendance-checkin-panel">

        <div className="panel-header">
          <div>
            <h3>Client Check-In</h3>
            <p>Search and select a client to check in.</p>
          </div>
        </div>

        <form
          className="attendance-checkin-form"
          onSubmit={handleCheckIn}
        >

          <label>
            Search Client

            <input
              type="search"
              value={checkInSearch}
              onChange={(event) => {
                setCheckInSearch(event.target.value)
                setSelectedClient('')
              }}
              placeholder="Enter client name or email..."
              autoComplete="off"
            />
          </label>

          {checkInSearch.trim() && !selectedClient && (
            <div>
              {filteredEligibleClients.length > 0 ? (
                filteredEligibleClients.map((client) => (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => {
                      setSelectedClient(String(client.id))
                      setCheckInSearch(client.fullName)
                    }}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '12px',
                      marginTop: '5px',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <strong>{client.fullName}</strong>
                    <br />
                    {client.email}
                  </button>
                ))
              ) : (
                <p className="attendance-help">
                  No matching available clients found.
                </p>
              )}
            </div>
          )}

          {selectedClient && (
            <p className="attendance-help">
              Selected: {checkInSearch}
            </p>
          )}

          <label>
            Notes

            <input
              type="text"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Optional attendance notes"
              maxLength="2000"
            />
          </label>

          <button
            type="submit"
            className="add-client-button"
            disabled={saving || loading || !selectedClient}
          >
            {saving ? 'Processing...' : 'Check In'}
          </button>

        </form>

        {eligibleClients.length === 0 && !loading && (
          <p className="attendance-help">
            No available active clients. Clients already inside are excluded.
          </p>
        )}

      </div>

      {/* CURRENTLY INSIDE */}

      <div className="panel attendance-active-panel">

        <div className="panel-header">
          <div>
            <h3>Currently Inside</h3>
            <p>Clients who have checked in but not checked out.</p>
          </div>

          <span className="attendance-count">
            {activeVisits.length} inside
          </span>
        </div>

        {loading ? (
          <div className="clients-message">
            Loading active visits...
          </div>
        ) : activeVisits.length === 0 ? (
          <div className="clients-message">
            No clients are currently checked in.
          </div>
        ) : (
          <div className="clients-table-wrapper">

            <table className="clients-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Membership</th>
                  <th>Check-In Time</th>
                  <th>Checked In By</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {activeVisits.map((visit) => (
                  <tr key={visit.id}>
                    <td>{visit.clientName}</td>
                    <td>{visit.membershipPlanName || '—'}</td>
                    <td>{formatDateTime(visit.checkInAt)}</td>
                    <td>{visit.checkedInByName || '—'}</td>

                    <td>
                      <button
                        className="delete-client-button"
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

      </div>

      {/* ATTENDANCE HISTORY */}

      <div className="panel clients-table-panel attendance-history-panel">

        <div className="panel-header">
          <div>
            <h3>Attendance History</h3>
            <p>All recorded gym visits.</p>
          </div>
        </div>

        <div className="clients-search">
          <input
            type="search"
            placeholder="Search by client, membership or staff..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <span>{filteredAttendance.length} records</span>
        </div>

        <div className="client-status-filters">

          <button
            className={statusFilter === 'ALL' ? 'active' : ''}
            onClick={() => setStatusFilter('ALL')}
          >
            All ({attendance.length})
          </button>

          <button
            className={statusFilter === 'ACTIVE' ? 'active' : ''}
            onClick={() => setStatusFilter('ACTIVE')}
          >
            Inside ({activeVisits.length})
          </button>

          <button
            className={statusFilter === 'COMPLETED' ? 'active' : ''}
            onClick={() => setStatusFilter('COMPLETED')}
          >
            Completed ({completedVisits})
          </button>

        </div>

        {loading ? (
          <div className="clients-message">
            Loading attendance history...
          </div>
        ) : filteredAttendance.length === 0 ? (
          <div className="clients-message">
            No matching attendance records found.
          </div>
        ) : (
          <div className="clients-table-wrapper">

            <table className="clients-table">

              <thead>
                <tr>
                  <th>Client</th>
                  <th>Membership</th>
                  <th>Check-In</th>
                  <th>Check-Out</th>
                  <th>Checked In By</th>
                  <th>Checked Out By</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredAttendance.map((record) => (
                  <tr key={record.id}>
                    <td>{record.clientName}</td>
                    <td>{record.membershipPlanName || '—'}</td>
                    <td>{formatDateTime(record.checkInAt)}</td>
                    <td>{formatDateTime(record.checkOutAt)}</td>
                    <td>{record.checkedInByName || '—'}</td>
                    <td>{record.checkedOutByName || '—'}</td>

                    <td>
                      <span
                        className={`client-status-badge ${
                          record.checkOutAt
                            ? 'status-inactive'
                            : 'status-active'
                        }`}
                      >
                        {record.checkOutAt ? 'Completed' : 'Inside'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>

          </div>
        )}

      </div>

    </section>
  )
}

export default AttendancePage
