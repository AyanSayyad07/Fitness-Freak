import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getYogaBatches,
  createYogaBatch,
  updateYogaBatch,
  deactivateYogaBatch,
  activateYogaBatch,
  getYogaSessions,
  createYogaSession,
  cancelYogaSession,
  completeYogaSession,
  getYogaBookings,
  createYogaBooking,
  cancelYogaBooking,
  attendYogaBooking,
  noShowYogaBooking,
  getClients,
  getStaff,
} from './services/api'
import {
  CalendarIcon,
  CheckCircleIcon,
  EditIcon,
  PlusIcon,
  RefreshIcon,
  YogaIcon,
} from './components/Icons'
import {
  AlertBanner,
  Card,
  ConfirmDialog,
  EmptyState,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  StatCard,
  StatusBadge,
} from './components/UI'

const PAGE_SIZE = 10

function getToday() {
  return new Date().toLocaleDateString('en-CA', {
    timeZone: 'Asia/Kolkata',
  })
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

function YogaPage({ credentials, currentUser, onToast }) {
  const isOwner = !currentUser || currentUser.role === 'OWNER'

  const [activeTab, setActiveTab] = useState('Batches')
  const [batches, setBatches] = useState([])
  const [sessions, setSessions] = useState([])
  const [bookings, setBookings] = useState([])
  const [clients, setClients] = useState([])
  const [staff, setStaff] = useState([])
  const [staffLoading, setStaffLoading] = useState(isOwner)
  const [staffError, setStaffError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [confirmState, setConfirmState] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [bookingLoadingId, setBookingLoadingId] = useState(null)

  const [showBookModal, setShowBookModal] = useState(false)
  const [bookingForm, setBookingForm] = useState({ sessionId: '', clientId: '' })
  const [bookingError, setBookingError] = useState('')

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

  const fetchYogaData = useCallback(async () => {
    const [batchData, sessionData, bookingData, clientData] = await Promise.all([
      getYogaBatches(credentials),
      getYogaSessions(credentials),
      getYogaBookings(credentials),
      getClients(credentials),
    ])

    return {
      batches: Array.isArray(batchData) ? batchData : [],
      sessions: Array.isArray(sessionData) ? sessionData : [],
      bookings: Array.isArray(bookingData) ? bookingData : [],
      clients: Array.isArray(clientData)
        ? clientData.filter((c) => c.status === 'ACTIVE')
        : [],
    }
  }, [credentials])

  const loadData = useCallback(
    async (showLoader = true) => {
      if (showLoader) setLoading(true)
      setError('')

      try {
        const data = await fetchYogaData()
        setBatches(data.batches)
        setSessions(data.sessions)
        setBookings(data.bookings)
        setClients(data.clients)
      } catch (err) {
        setError(err.message || 'Unable to load yoga data.')
      } finally {
        if (showLoader) setLoading(false)
      }
    },
    [fetchYogaData]
  )

  const loadStaff = useCallback(async () => {
    if (!isOwner) {
      setStaff([])
      setStaffLoading(false)
      setStaffError(
        'Instructor assignment list is available to the OWNER account.'
      )
      return
    }
    setStaffLoading(true)
    setStaffError('')

    try {
      const data = await getStaff(credentials)
      setStaff(Array.isArray(data) ? data : [])
    } catch {
      setStaff([])
      setStaffError(
        'Staff list is available to the OWNER account only. You can still manage existing batches.'
      )
    } finally {
      setStaffLoading(false)
    }
  }, [credentials, isOwner])

  useEffect(() => {
    let active = true
    fetchYogaData()
      .then((data) => {
        if (!active) return
        setBatches(data.batches)
        setSessions(data.sessions)
        setBookings(data.bookings)
        setClients(data.clients)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load yoga data.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    if (isOwner) {
      getStaff(credentials)
        .then((data) => {
          if (!active) return
          setStaff(Array.isArray(data) ? data : [])
          setStaffError('')
        })
        .catch(() => {
          if (!active) return
          setStaff([])
          setStaffError(
            'Staff list is available to the OWNER account only. You can still manage existing batches.'
          )
        })
        .finally(() => {
          if (active) setStaffLoading(false)
        })
    }

    return () => {
      active = false
    }
  }, [credentials, fetchYogaData, isOwner])

  function updateBatchField(event) {
    const { name, value } = event.target
    setBatchForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function handleBatchSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    if (batchForm.endTime <= batchForm.startTime) {
      setError('End time must be after start time.')
      return
    }

    setSaving(true)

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
        const msg = 'Yoga batch updated successfully.'
        setMessage(msg)
        onToast?.(msg, 'success')
      } else {
        await createYogaBatch(credentials, batchData)
        const msg = 'Yoga batch created successfully.'
        setMessage(msg)
        onToast?.(msg, 'success')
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

  async function handleActivateBatch(batchId) {
    setError('')
    setMessage('')
    try {
      await activateYogaBatch(credentials, batchId)
      const msg = 'Yoga batch reactivated successfully.'
      setMessage(msg)
      onToast?.(msg, 'success')
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to reactivate batch.')
    }
  }

  async function handleSessionSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      await createYogaSession(credentials, sessionForm)
      const msg = 'Yoga session scheduled successfully.'
      setMessage(msg)
      onToast?.(msg, 'success')
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to schedule session.')
    } finally {
      setSaving(false)
    }
  }

  async function handleCompleteSession(sessionId) {
    setError('')
    setMessage('')

    try {
      await completeYogaSession(credentials, sessionId)
      const msg = 'Yoga session marked as completed.'
      setMessage(msg)
      onToast?.(msg, 'success')
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to update session.')
    }
  }

  async function handleCreateBooking(event) {
    event.preventDefault()
    setBookingError('')
    setSaving(true)

    try {
      await createYogaBooking(credentials, {
        sessionId: bookingForm.sessionId,
        clientId: bookingForm.clientId,
      })
      setShowBookModal(false)
      setBookingForm({ sessionId: '', clientId: '' })
      const msg = 'Yoga booking created successfully.'
      setMessage(msg)
      onToast?.(msg, 'success')
      await loadData(false)
    } catch (err) {
      setBookingError(err.message || 'Unable to create yoga booking.')
    } finally {
      setSaving(false)
    }
  }

  async function handleBookingStatus(bookingId, action) {
    setBookingLoadingId(`${bookingId}-${action}`)
    setError('')
    setMessage('')
    try {
      if (action === 'attend') {
        await attendYogaBooking(credentials, bookingId)
        const msg = 'Booking marked as attended.'
        setMessage(msg)
        onToast?.(msg, 'success')
      } else {
        await noShowYogaBooking(credentials, bookingId)
        const msg = 'Booking marked as no-show.'
        setMessage(msg)
        onToast?.(msg, 'success')
      }
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to update booking status.')
    } finally {
      setBookingLoadingId(null)
    }
  }

  async function executeConfirmedAction() {
    if (!confirmState) return
    setConfirming(true)
    setError('')
    setMessage('')

    try {
      if (confirmState.type === 'deactivate-batch') {
        await deactivateYogaBatch(credentials, confirmState.id)
        const msg = 'Yoga batch deactivated successfully.'
        setMessage(msg)
        onToast?.(msg, 'success')
      } else if (confirmState.type === 'cancel-session') {
        await cancelYogaSession(credentials, confirmState.id)
        const msg = 'Yoga session cancelled.'
        setMessage(msg)
        onToast?.(msg, 'success')
      } else if (confirmState.type === 'cancel-booking') {
        await cancelYogaBooking(credentials, confirmState.id)
        const msg = 'Yoga booking cancelled successfully.'
        setMessage(msg)
        onToast?.(msg, 'success')
      }
      setConfirmState(null)
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to complete action.')
      setConfirmState(null)
    } finally {
      setConfirming(false)
    }
  }

  const activeStaff = staff.filter(
    (member) => String(member.status || '').toUpperCase() === 'ACTIVE'
  )

  const selectedBatch = batches.find((batch) => batch.id === editingBatchId)
  const selectedInstructorMissing =
    batchForm.instructorId &&
    !activeStaff.some((member) => member.id === batchForm.instructorId)

  const activeBatches = batches.filter((batch) => batch.active).length
  const scheduledSessions = sessions.filter(
    (session) => session.status === 'SCHEDULED'
  ).length
  const confirmedBookings = bookings.filter(
    (booking) => booking.status === 'CONFIRMED'
  ).length

  const bookableSessions = useMemo(() => {
    const now = new Date()
    return sessions.filter(
      (s) =>
        s.status === 'SCHEDULED' &&
        s.startAt &&
        new Date(s.startAt) > now
    )
  }, [sessions])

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

  const currentList =
    activeTab === 'Batches'
      ? filteredBatches
      : activeTab === 'Sessions'
        ? filteredSessions
        : filteredBookings

  const totalPages = Math.max(1, Math.ceil(currentList.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

  const paginatedList = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return currentList.slice(start, start + PAGE_SIZE)
  }, [currentList, safePage])

  function changeTab(tab) {
    setActiveTab(tab)
    setSearch('')
    setPage(1)
    setError('')
    setMessage('')
  }

  return (
    <div className="ff-page-stack">
      <PageHeader
        eyebrow="Classes & Schedules"
        title="Yoga Management"
        subtitle="Manage yoga batches, class schedules, and client bookings."
        actions={
          <>
            <button
              type="button"
              className="ff-btn ff-btn-secondary"
              onClick={() => {
                loadData()
                loadStaff()
              }}
              disabled={loading}
            >
              <RefreshIcon size={15} />
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
            <button
              type="button"
              className="ff-btn ff-btn-primary"
              onClick={() => {
                setBookingForm({
                  sessionId: bookableSessions[0]?.id || '',
                  clientId: '',
                })
                setBookingError('')
                setShowBookModal(true)
              }}
            >
              <PlusIcon size={16} />
              Book Client
            </button>
          </>
        }
      />

      <section className="ff-stats-grid cols-3">
        <StatCard
          featured
          label="Total Batches"
          value={batches.length}
          description={`${activeBatches} active batches`}
          icon={<YogaIcon size={19} />}
          badge={{ text: 'Classes' }}
        />
        <StatCard
          label="Scheduled Sessions"
          value={scheduledSessions}
          description="Awaiting completion"
          icon={<CalendarIcon size={19} />}
          tone="blue"
          badge={{ text: 'Upcoming', tone: 'info' }}
        />
        <StatCard
          label="Confirmed Bookings"
          value={confirmedBookings}
          description="Active client reservations"
          icon={<CheckCircleIcon size={19} />}
          tone="green"
          badge={{ text: 'Confirmed', tone: 'success' }}
        />
      </section>

      <div className="ff-tabs" role="tablist">
        {['Batches', 'Sessions', 'Bookings'].map((tab) => (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            key={tab}
            className={`ff-tab ${activeTab === tab ? 'is-active' : ''}`}
            onClick={() => changeTab(tab)}
          >
            {tab}
            <span className="ff-tab-count">
              {tab === 'Batches'
                ? batches.length
                : tab === 'Sessions'
                  ? sessions.length
                  : bookings.length}
            </span>
          </button>
        ))}
      </div>

      {error && (
        <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      )}
      {message && (
        <AlertBanner type="success" message={message} onDismiss={() => setMessage('')} />
      )}

      {loading ? (
        <LoadingState message="Loading yoga data..." rows={5} />
      ) : (
        <>
          {activeTab === 'Batches' && (
            <>
              <Card
                eyebrow={editingBatchId ? 'Editing Batch' : 'New Batch'}
                title={editingBatchId ? 'Edit Yoga Batch' : 'Create Yoga Batch'}
                subtitle={
                  editingBatchId
                    ? 'Update the selected yoga batch details.'
                    : 'Add a new recurring yoga class batch to your studio.'
                }
                headerRight={
                  editingBatchId && <StatusBadge status="NEW" label="Editing" />
                }
              >
                <form onSubmit={handleBatchSubmit}>
                  <div className="ff-form-grid cols-3">
                    <div className="ff-field">
                      <label htmlFor="yoga-batch-name">Batch Name *</label>
                      <input
                        id="yoga-batch-name"
                        className="ff-input"
                        name="name"
                        value={batchForm.name}
                        onChange={updateBatchField}
                        placeholder="e.g. Morning Yoga"
                        required
                      />
                    </div>

                    <div className="ff-field">
                      <label htmlFor="yoga-instructor">Instructor</label>
                      <select
                        id="yoga-instructor"
                        className="ff-select"
                        name="instructorId"
                        value={batchForm.instructorId}
                        onChange={updateBatchField}
                        disabled={staffLoading || activeStaff.length === 0}
                      >
                        <option value="">No instructor assigned</option>
                        {selectedInstructorMissing && (
                          <option value={batchForm.instructorId}>
                            {selectedBatch?.instructorName ||
                              'Previously assigned instructor'}
                          </option>
                        )}
                        {activeStaff.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.fullName}
                          </option>
                        ))}
                      </select>

                      {staffLoading && (
                        <span className="ff-field-hint">Loading instructors...</span>
                      )}
                      {!staffLoading && staffError && (
                        <span className="ff-field-hint">{staffError}</span>
                      )}
                      {!staffLoading && !staffError && activeStaff.length === 0 && (
                        <span className="ff-field-hint">
                          No active staff members found. Add staff first.
                        </span>
                      )}
                    </div>

                    <div className="ff-field">
                      <label htmlFor="yoga-capacity">Class Capacity *</label>
                      <input
                        id="yoga-capacity"
                        className="ff-input"
                        type="number"
                        name="capacity"
                        min="1"
                        value={batchForm.capacity}
                        onChange={updateBatchField}
                        required
                      />
                    </div>

                    <div className="ff-field">
                      <label htmlFor="yoga-start">Start Time *</label>
                      <input
                        id="yoga-start"
                        className="ff-input"
                        type="time"
                        name="startTime"
                        value={batchForm.startTime}
                        onChange={updateBatchField}
                        required
                      />
                    </div>

                    <div className="ff-field">
                      <label htmlFor="yoga-end">End Time *</label>
                      <input
                        id="yoga-end"
                        className="ff-input"
                        type="time"
                        name="endTime"
                        value={batchForm.endTime}
                        onChange={updateBatchField}
                        required
                      />
                    </div>
                  </div>

                  <div className="ff-form-actions">
                    {editingBatchId && (
                      <button
                        type="button"
                        className="ff-btn ff-btn-ghost"
                        onClick={resetBatchForm}
                      >
                        Cancel Edit
                      </button>
                    )}
                    <button
                      type="submit"
                      className="ff-btn ff-btn-primary"
                      disabled={saving}
                    >
                      <PlusIcon size={15} />
                      {saving
                        ? 'Saving...'
                        : editingBatchId
                          ? 'Save Changes'
                          : 'Create Batch'}
                    </button>
                  </div>
                </form>
              </Card>

              <Card
                title="Yoga Batches"
                subtitle="View and manage all studio yoga batches."
                headerRight={
                  <SearchInput
                    value={search}
                    onChange={(value) => {
                      setSearch(value)
                      setPage(1)
                    }}
                    placeholder="Search batches..."
                  />
                }
              >
                {filteredBatches.length === 0 ? (
                  <EmptyState
                    icon={<YogaIcon size={22} />}
                    title={
                      batches.length === 0
                        ? 'No yoga batches found'
                        : 'No batches match your search'
                    }
                    description={
                      batches.length === 0
                        ? 'Create your first yoga batch using the form above.'
                        : 'Try clearing or adjusting your search query.'
                    }
                  />
                ) : (
                  <>
                    <div className="ff-table-wrap">
                      <table className="ff-table">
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
                          {paginatedList.map((batch) => (
                            <tr key={batch.id}>
                              <td>
                                <strong style={{ color: 'var(--ff-text-primary)' }}>
                                  {batch.name}
                                </strong>
                              </td>
                              <td>{batch.instructorName || 'Not assigned'}</td>
                              <td>
                                {batch.startTime} – {batch.endTime}
                              </td>
                              <td>{batch.capacity} people</td>
                              <td>
                                <StatusBadge
                                  status={batch.active ? 'ACTIVE' : 'INACTIVE'}
                                />
                              </td>
                              <td>
                                <div className="ff-row-actions">
                                  <button
                                    type="button"
                                    className="ff-btn ff-btn-secondary ff-btn-sm"
                                    onClick={() => handleEditBatch(batch)}
                                  >
                                    <EditIcon size={14} />
                                    Edit
                                  </button>
                                  {batch.active ? (
                                    <button
                                      type="button"
                                      className="ff-btn ff-btn-danger-outline ff-btn-sm"
                                      onClick={() =>
                                        setConfirmState({
                                          type: 'deactivate-batch',
                                          id: batch.id,
                                          title: 'Deactivate Yoga Batch',
                                          message: `Are you sure you want to deactivate "${batch.name}"?`,
                                          confirmLabel: 'Deactivate',
                                        })
                                      }
                                    >
                                      Deactivate
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      className="ff-btn ff-btn-soft ff-btn-sm"
                                      onClick={() => handleActivateBatch(batch.id)}
                                    >
                                      Activate
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <Pagination
                      currentPage={safePage}
                      totalItems={filteredBatches.length}
                      pageSize={PAGE_SIZE}
                      onPageChange={setPage}
                    />
                  </>
                )}
              </Card>
            </>
          )}

          {activeTab === 'Sessions' && (
            <>
              <Card
                eyebrow="Schedule"
                title="Schedule Yoga Session"
                subtitle="Create an upcoming session for one of your active batches."
              >
                <form onSubmit={handleSessionSubmit}>
                  <div className="ff-form-grid">
                    <div className="ff-field">
                      <label htmlFor="session-batch">Select Batch *</label>
                      <select
                        id="session-batch"
                        className="ff-select"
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
                    </div>

                    <div className="ff-field">
                      <label htmlFor="session-date">Session Date *</label>
                      <input
                        id="session-date"
                        className="ff-input"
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
                    </div>
                  </div>

                  {!batches.some((batch) => batch.active) && (
                    <p className="ff-field-hint" style={{ marginTop: '10px', marginBottom: 0 }}>
                      Create an active batch before scheduling a session.
                    </p>
                  )}

                  <div className="ff-form-actions">
                    <button
                      type="submit"
                      className="ff-btn ff-btn-primary"
                      disabled={saving || !batches.some((batch) => batch.active)}
                    >
                      <PlusIcon size={15} />
                      {saving ? 'Scheduling...' : 'Schedule Session'}
                    </button>
                  </div>
                </form>
              </Card>

              <Card
                title="Yoga Sessions"
                subtitle="Track scheduled, completed, and cancelled classes."
                headerRight={
                  <SearchInput
                    value={search}
                    onChange={(value) => {
                      setSearch(value)
                      setPage(1)
                    }}
                    placeholder="Search sessions..."
                  />
                }
              >
                {filteredSessions.length === 0 ? (
                  <EmptyState
                    icon={<CalendarIcon size={22} />}
                    title={
                      sessions.length === 0
                        ? 'No yoga sessions found'
                        : 'No sessions match your search'
                    }
                    description="Scheduled sessions will appear here."
                  />
                ) : (
                  <>
                    <div className="ff-table-wrap">
                      <table className="ff-table">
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
                          {paginatedList.map((session) => (
                            <tr key={session.id}>
                              <td>
                                <strong style={{ color: 'var(--ff-text-primary)' }}>
                                  {session.batchName}
                                </strong>
                              </td>
                              <td>{formatDate(session.sessionDate)}</td>
                              <td>{formatTime(session.startAt)}</td>
                              <td>{formatTime(session.endAt)}</td>
                              <td>{session.capacity}</td>
                              <td>
                                <StatusBadge status={session.status} />
                              </td>
                              <td>
                                {session.status === 'SCHEDULED' ? (
                                  <div className="ff-row-actions">
                                    <button
                                      type="button"
                                      className="ff-btn ff-btn-soft ff-btn-sm"
                                      onClick={() => handleCompleteSession(session.id)}
                                    >
                                      Complete
                                    </button>
                                    <button
                                      type="button"
                                      className="ff-btn ff-btn-danger-outline ff-btn-sm"
                                      onClick={() =>
                                        setConfirmState({
                                          type: 'cancel-session',
                                          id: session.id,
                                          title: 'Cancel Yoga Session',
                                          message:
                                            'Are you sure you want to cancel this session?',
                                          confirmLabel: 'Cancel Session',
                                        })
                                      }
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <span className="ff-cell-sub">No actions</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <Pagination
                      currentPage={safePage}
                      totalItems={filteredSessions.length}
                      pageSize={PAGE_SIZE}
                      onPageChange={setPage}
                    />
                  </>
                )}
              </Card>
            </>
          )}

          {activeTab === 'Bookings' && (
            <Card
              title="Yoga Bookings"
              subtitle="Book clients into upcoming sessions and manage attendance status."
              headerRight={
                <SearchInput
                  value={search}
                  onChange={(value) => {
                    setSearch(value)
                    setPage(1)
                  }}
                  placeholder="Search client or batch..."
                />
              }
            >
              {filteredBookings.length === 0 ? (
                <EmptyState
                  icon={<YogaIcon size={22} />}
                  title={
                    bookings.length === 0
                      ? 'No yoga bookings found'
                      : 'No bookings match your search'
                  }
                  description="Client yoga bookings will appear here."
                />
              ) : (
                <>
                  <div className="ff-table-wrap">
                    <table className="ff-table">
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
                        {paginatedList.map((booking) => (
                          <tr key={booking.id}>
                            <td>
                              <strong style={{ color: 'var(--ff-text-primary)' }}>
                                {booking.clientName}
                              </strong>
                            </td>
                            <td>{booking.batchName}</td>
                            <td>{formatDate(booking.sessionDate)}</td>
                            <td>
                              <StatusBadge status={booking.status} />
                            </td>
                            <td>{formatDate(booking.bookedAt)}</td>
                            <td>
                              {booking.status === 'CONFIRMED' ? (
                                <div className="ff-row-actions">
                                  <button
                                    type="button"
                                    className="ff-btn ff-btn-soft ff-btn-sm"
                                    disabled={Boolean(bookingLoadingId)}
                                    onClick={() =>
                                      handleBookingStatus(booking.id, 'attend')
                                    }
                                  >
                                    {bookingLoadingId === `${booking.id}-attend`
                                      ? '...'
                                      : 'Attended'}
                                  </button>
                                  <button
                                    type="button"
                                    className="ff-btn ff-btn-secondary ff-btn-sm"
                                    disabled={Boolean(bookingLoadingId)}
                                    onClick={() =>
                                      handleBookingStatus(booking.id, 'no-show')
                                    }
                                  >
                                    {bookingLoadingId === `${booking.id}-no-show`
                                      ? '...'
                                      : 'No-show'}
                                  </button>
                                  <button
                                    type="button"
                                    className="ff-btn ff-btn-danger-outline ff-btn-sm"
                                    disabled={Boolean(bookingLoadingId)}
                                    onClick={() =>
                                      setConfirmState({
                                        type: 'cancel-booking',
                                        id: booking.id,
                                        title: 'Cancel Booking',
                                        message:
                                          'Are you sure you want to cancel this booking?',
                                        confirmLabel: 'Cancel Booking',
                                      })
                                    }
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <span className="ff-cell-sub">No actions</span>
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
          )}
        </>
      )}

      {/* Book Client into Yoga Session Modal */}
      <Modal
        open={showBookModal}
        onClose={() => setShowBookModal(false)}
        eyebrow="Yoga Booking"
        title="Book Client into Yoga Session"
        subtitle="Client must hold an active Yoga or Combined membership covering the session date."
        size="md"
        busy={saving}
      >
        <form onSubmit={handleCreateBooking}>
          <div className="ff-form-grid" style={{ gridTemplateColumns: '1fr' }}>
            <div className="ff-field">
              <label htmlFor="book-session">Upcoming Scheduled Session *</label>
              <select
                id="book-session"
                className="ff-select"
                value={bookingForm.sessionId}
                onChange={(e) =>
                  setBookingForm({ ...bookingForm, sessionId: e.target.value })
                }
                required
              >
                <option value="">Select a scheduled session</option>
                {bookableSessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.batchName} — {formatDate(s.sessionDate)} ({formatTime(s.startAt)})
                  </option>
                ))}
              </select>
              {bookableSessions.length === 0 && (
                <span className="ff-field-hint">
                  No upcoming future sessions available. Schedule one under the Sessions tab first.
                </span>
              )}
            </div>

            <div className="ff-field">
              <label htmlFor="book-client">Client *</label>
              <select
                id="book-client"
                className="ff-select"
                value={bookingForm.clientId}
                onChange={(e) =>
                  setBookingForm({ ...bookingForm, clientId: e.target.value })
                }
                required
              >
                <option value="">Select an active client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} — {c.email}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {bookingError && (
            <div style={{ marginTop: '14px' }}>
              <AlertBanner type="error" message={bookingError} />
            </div>
          )}

          <div className="ff-form-actions">
            <button
              type="button"
              className="ff-btn ff-btn-ghost"
              onClick={() => setShowBookModal(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="ff-btn ff-btn-primary"
              disabled={saving || bookableSessions.length === 0}
            >
              {saving ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || 'Confirm Action'}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        tone="danger"
        loading={confirming}
        onConfirm={executeConfirmedAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  )
}

export default YogaPage
