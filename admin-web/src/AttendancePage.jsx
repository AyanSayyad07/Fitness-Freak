import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getAttendance,
  getActiveAttendance,
  getClients,
  checkInClient,
  checkOutClient,
} from './services/api'
import {
  AttendanceIcon,
  CheckCircleIcon,
  CheckIcon,
  RefreshIcon,
  SearchIcon,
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

function AttendancePage({ credentials, onToast }) {
  const [attendance, setAttendance] = useState([])
  const [activeVisits, setActiveVisits] = useState([])
  const [clients, setClients] = useState([])
  const [search, setSearch] = useState('')
  const [checkInSearch, setCheckInSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [page, setPage] = useState(1)
  const [selectedClient, setSelectedClient] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [checkoutTarget, setCheckoutTarget] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const fetchAttendanceData = useCallback(async () => {
    const [attendanceData, activeData, clientData] = await Promise.all([
      getAttendance(credentials),
      getActiveAttendance(credentials),
      getClients(credentials),
    ])

    return {
      attendance: attendanceData || [],
      activeVisits: activeData || [],
      clients: (clientData || []).filter((client) => client.status === 'ACTIVE'),
    }
  }, [credentials])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await fetchAttendanceData()
      setAttendance(data.attendance)
      setActiveVisits(data.activeVisits)
      setClients(data.clients)
    } catch (err) {
      setError(err.message || 'Unable to load attendance records.')
    } finally {
      setLoading(false)
    }
  }, [fetchAttendanceData])

  useEffect(() => {
    let active = true
    fetchAttendanceData()
      .then((data) => {
        if (!active) return
        setAttendance(data.attendance)
        setActiveVisits(data.activeVisits)
        setClients(data.clients)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load attendance records.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchAttendanceData])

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

      const msg = 'Client checked in successfully.'
      setSuccess(msg)
      onToast?.(msg, 'success')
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

  async function confirmCheckOut() {
    if (!checkoutTarget) return
    const client = checkoutTarget

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await checkOutClient(credentials, client.clientId)
      const msg = `${client.clientName} checked out successfully.`
      setSuccess(msg)
      onToast?.(msg, 'success')
      setCheckoutTarget(null)
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to check out client.')
      setCheckoutTarget(null)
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

  const totalPages = Math.max(1, Math.ceil(filteredAttendance.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

  const paginatedAttendance = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredAttendance.slice(start, start + PAGE_SIZE)
  }, [filteredAttendance, safePage])

  const completedVisits = attendance.filter((record) => record.checkOutAt).length

  return (
    <div className="ff-page-stack">
      <PageHeader
        eyebrow="Studio Activity"
        title="Attendance"
        subtitle="Manage client check-ins, monitor active visits, and review attendance history."
        actions={
          <button
            type="button"
            className="ff-btn ff-btn-secondary"
            onClick={loadData}
            disabled={loading || saving}
          >
            <RefreshIcon size={15} />
            Refresh
          </button>
        }
      />

      {error && (
        <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      )}
      {success && (
        <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />
      )}

      <section className="ff-stats-grid cols-3">
        <StatCard
          featured
          label="Currently Inside"
          value={activeVisits.length}
          description="Clients currently at the studio"
          icon={<CheckCircleIcon size={19} />}
          badge={{ text: 'Live' }}
        />
        <StatCard
          label="Total Visits"
          value={attendance.length}
          description="All recorded attendance entries"
          icon={<AttendanceIcon size={19} />}
          tone="purple"
        />
        <StatCard
          label="Completed Visits"
          value={completedVisits}
          description="Visits with completed check-out"
          icon={<CheckIcon size={19} />}
          tone="green"
          badge={{ text: 'Checked Out', tone: 'success' }}
        />
      </section>

      <Card
        eyebrow="Quick Action"
        title="Client Check-In"
        subtitle="Find an active member and record their studio arrival."
      >
        <form onSubmit={handleCheckIn}>
          <div className="ff-form-grid">
            <div className="ff-field ff-autocomplete">
              <label htmlFor="attendance-client-search">Search Client *</label>
              <input
                id="attendance-client-search"
                className="ff-input"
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
                <div className="ff-autocomplete-list">
                  {filteredEligibleClients.length > 0 ? (
                    filteredEligibleClients.map((client) => (
                      <button
                        key={client.id}
                        type="button"
                        className="ff-autocomplete-item"
                        onClick={() => {
                          setSelectedClient(String(client.id))
                          setCheckInSearch(client.fullName)
                        }}
                      >
                        <span className="ff-avatar-badge">
                          {(client.fullName || '?').charAt(0).toUpperCase()}
                        </span>
                        <span className="ff-autocomplete-item-info">
                          <strong>{client.fullName}</strong>
                          <small>{client.email}</small>
                        </span>
                        <span className="ff-btn ff-btn-soft ff-btn-sm">
                          Select
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="ff-chart-empty" style={{ padding: '16px' }}>
                      No matching available clients found.
                    </div>
                  )}
                </div>
              )}

              {selectedClient && (
                <span className="ff-selected-chip">
                  <CheckIcon size={13} />
                  Selected: {checkInSearch}
                </span>
              )}
            </div>

            <div className="ff-field">
              <label htmlFor="attendance-notes">
                Notes <span>(Optional)</span>
              </label>
              <input
                id="attendance-notes"
                className="ff-input"
                type="text"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Add attendance notes..."
                maxLength={2000}
              />
            </div>
          </div>

          {eligibleClients.length === 0 && !loading && (
            <p className="ff-field-hint" style={{ marginTop: '10px', marginBottom: 0 }}>
              All active clients are currently checked in, or no active clients are available.
            </p>
          )}

          <div className="ff-form-actions">
            <button
              type="submit"
              className="ff-btn ff-btn-primary"
              disabled={saving || loading || !selectedClient}
            >
              <CheckIcon size={16} />
              {saving ? 'Processing...' : 'Check In Client'}
            </button>
          </div>
        </form>
      </Card>

      <Card
        eyebrow="Live Status"
        title="Currently Inside"
        subtitle="Clients who have checked in and are currently on-site."
        headerRight={
          <StatusBadge
            status="ACTIVE"
            label={`${activeVisits.length} Inside`}
          />
        }
      >
        {loading ? (
          <LoadingState message="Loading active visits..." rows={3} />
        ) : activeVisits.length === 0 ? (
          <EmptyState
            icon={<CheckCircleIcon size={22} />}
            title="No active visits"
            description="There are currently no clients checked in at the studio."
          />
        ) : (
          <div className="ff-table-wrap">
            <table className="ff-table">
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
                    <td>
                      <strong style={{ color: 'var(--ff-text-primary)' }}>
                        {visit.clientName}
                      </strong>
                    </td>
                    <td>{visit.membershipPlanName || '—'}</td>
                    <td>{formatDateTime(visit.checkInAt)}</td>
                    <td>{visit.checkedInByName || '—'}</td>
                    <td>
                      <button
                        type="button"
                        className="ff-btn ff-btn-secondary ff-btn-sm"
                        onClick={() => setCheckoutTarget(visit)}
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
      </Card>

      <Card
        eyebrow="Visit Records"
        title="Attendance History"
        subtitle={`Showing ${filteredAttendance.length} visit records`}
      >
        <div className="ff-toolbar">
          <div className="ff-toolbar-left">
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value)
                setPage(1)
              }}
              placeholder="Search client, membership or staff..."
            />
            <FilterPills
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value)
                setPage(1)
              }}
              options={[
                { value: 'ALL', label: 'All', count: attendance.length },
                { value: 'ACTIVE', label: 'Inside', count: activeVisits.length },
                { value: 'COMPLETED', label: 'Completed', count: completedVisits },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading attendance history..." rows={5} />
        ) : filteredAttendance.length === 0 ? (
          <EmptyState
            icon={<SearchIcon size={22} />}
            title="No matching attendance records"
            description="Try changing your search or selecting another filter."
          />
        ) : (
          <>
            <div className="ff-table-wrap">
              <table className="ff-table">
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
                  {paginatedAttendance.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <strong style={{ color: 'var(--ff-text-primary)' }}>
                          {record.clientName}
                        </strong>
                      </td>
                      <td>{record.membershipPlanName || '—'}</td>
                      <td>{formatDateTime(record.checkInAt)}</td>
                      <td>{formatDateTime(record.checkOutAt)}</td>
                      <td>{record.checkedInByName || '—'}</td>
                      <td>{record.checkedOutByName || '—'}</td>
                      <td>
                        <StatusBadge
                          status={record.checkOutAt ? 'COMPLETED' : 'ACTIVE'}
                          label={record.checkOutAt ? 'Completed' : 'Inside'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={safePage}
              totalItems={filteredAttendance.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(checkoutTarget)}
        title="Check Out Client"
        message={`Check out ${checkoutTarget?.clientName}?`}
        confirmLabel="Check Out"
        tone="primary"
        loading={saving}
        onConfirm={confirmCheckOut}
        onCancel={() => setCheckoutTarget(null)}
      />
    </div>
  )
}

export default AttendancePage
