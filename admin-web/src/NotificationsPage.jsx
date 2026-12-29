import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getNotificationRecipients,
  getNotificationHistory,
  sendAnnouncement,
  markNotificationAsRead,
} from './services/api'
import {
  AttendanceIcon,
  CheckCircleIcon,
  CheckIcon,
  ClientsIcon,
  MailIcon,
  NotificationsIcon,
  RefreshIcon,
  SendIcon,
} from './components/Icons'
import {
  AlertBanner,
  Card,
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

function formatDate(value) {
  if (!value) return '—'

  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function NotificationsPage({ credentials, onToast }) {
  const [recipients, setRecipients] = useState([])
  const [history, setHistory] = useState([])
  const [selectedClients, setSelectedClients] = useState([])
  const [sendToAll, setSendToAll] = useState(true)
  const [search, setSearch] = useState('')
  const [historySearch, setHistorySearch] = useState('')
  const [historyFilter, setHistoryFilter] = useState('ALL')
  const [page, setPage] = useState(1)
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [sendEmail, setSendEmail] = useState(true)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [markingId, setMarkingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [result, setResult] = useState(null)

  const fetchNotificationsData = useCallback(async () => {
    const [recipientData, historyData] = await Promise.all([
      getNotificationRecipients(credentials),
      getNotificationHistory(credentials),
    ])

    return {
      recipients: recipientData || [],
      history: historyData || [],
    }
  }, [credentials])

  const loadData = useCallback(
    async (showLoader = true) => {
      if (showLoader) setLoading(true)
      setError('')

      try {
        const data = await fetchNotificationsData()
        setRecipients(data.recipients)
        setHistory(data.history)
      } catch (err) {
        setError(err.message || 'Unable to load notifications.')
      } finally {
        if (showLoader) setLoading(false)
      }
    },
    [fetchNotificationsData]
  )

  useEffect(() => {
    let active = true
    fetchNotificationsData()
      .then((data) => {
        if (!active) return
        setRecipients(data.recipients)
        setHistory(data.history)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load notifications.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchNotificationsData])

  const filteredRecipients = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return recipients

    return recipients.filter((client) =>
      `${client.fullName} ${client.email}`.toLowerCase().includes(term)
    )
  }, [recipients, search])

  const unreadCount = history.filter((item) => !item.read).length
  const sentCount = history.filter((item) => item.emailStatus === 'SENT').length
  const failedCount = history.filter((item) => item.emailStatus === 'FAILED').length

  const filteredHistory = useMemo(() => {
    const term = historySearch.trim().toLowerCase()
    return history.filter((item) => {
      const matchesStatus =
        historyFilter === 'ALL' ||
        (historyFilter === 'UNREAD' && !item.read) ||
        (historyFilter === 'FAILED' && item.emailStatus === 'FAILED')

      const matchesSearch =
        !term ||
        (item.title || '').toLowerCase().includes(term) ||
        (item.message || '').toLowerCase().includes(term) ||
        (item.recipientName || '').toLowerCase().includes(term) ||
        (item.recipientEmail || '').toLowerCase().includes(term)

      return matchesStatus && matchesSearch
    })
  }, [history, historyFilter, historySearch])

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

  const paginatedHistory = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredHistory.slice(start, start + PAGE_SIZE)
  }, [filteredHistory, safePage])

  function toggleClient(clientId) {
    setSelectedClients((current) =>
      current.includes(clientId)
        ? current.filter((id) => id !== clientId)
        : [...current, clientId]
    )
  }

  function selectAllVisible() {
    const visibleIds = filteredRecipients.map((client) => client.clientId)
    const allVisibleSelected = visibleIds.every((id) =>
      selectedClients.includes(id)
    )

    if (allVisibleSelected) {
      setSelectedClients((current) =>
        current.filter((id) => !visibleIds.includes(id))
      )
    } else {
      setSelectedClients((current) => [
        ...new Set([...current, ...visibleIds]),
      ])
    }
  }

  async function handleSendAnnouncement(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setResult(null)

    if (!title.trim() || !message.trim()) {
      setError('Please enter an announcement title and message.')
      return
    }

    if (!sendToAll && selectedClients.length === 0) {
      setError('Please select at least one client.')
      return
    }

    setSending(true)

    try {
      const response = await sendAnnouncement(credentials, {
        title: title.trim(),
        message: message.trim(),
        sendEmail,
        clientIds: sendToAll ? [] : selectedClients,
      })

      setResult(response)
      const msg = 'Your announcement has been sent.'
      setSuccess(msg)
      onToast?.(msg, 'success')
      setTitle('')
      setMessage('')
      setSelectedClients([])
      setSendToAll(true)
      setSearch('')
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Failed to send announcement.')
    } finally {
      setSending(false)
    }
  }

  async function handleMarkAsRead(notificationId) {
    setError('')
    setMarkingId(notificationId)

    try {
      await markNotificationAsRead(credentials, notificationId)

      setHistory((current) =>
        current.map((item) =>
          item.id === notificationId ? { ...item, read: true } : item
        )
      )
      onToast?.('Notification marked as read.', 'success')
    } catch (err) {
      setError(err.message || 'Unable to update read status.')
    } finally {
      setMarkingId(null)
    }
  }

  if (loading) {
    return <LoadingState message="Loading notifications..." rows={5} />
  }

  return (
    <div className="ff-page-stack">
      <PageHeader
        eyebrow="Communication Center"
        title="Notifications"
        subtitle="Keep your members informed with studio updates, reminders, and announcements."
        actions={
          <button
            type="button"
            className="ff-btn ff-btn-secondary"
            onClick={() => loadData()}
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

      <section className="ff-stats-grid">
        <StatCard
          featured
          label="Eligible Members"
          value={recipients.length}
          description="Active client accounts"
          icon={<ClientsIcon size={19} />}
          badge={{ text: 'Audience' }}
        />
        <StatCard
          label="Announcements"
          value={history.length}
          description="Notifications created"
          icon={<NotificationsIcon size={19} />}
          tone="blue"
        />
        <StatCard
          label="Emails Delivered"
          value={sentCount}
          description="Successful email deliveries"
          icon={<CheckCircleIcon size={19} />}
          tone="green"
          badge={{ text: 'Delivered', tone: 'success' }}
        />
        <StatCard
          label="Unread"
          value={unreadCount}
          description={`${failedCount} email failures`}
          icon={<AttendanceIcon size={19} />}
          tone="amber"
        />
      </section>

      <section className="ff-grid-2">
        <Card
          eyebrow="01 / Compose"
          title="Create Announcement"
          subtitle="Write a message to share with your members."
        >
          <form onSubmit={handleSendAnnouncement} className="ff-auth-form">
            <div className="ff-field">
              <label htmlFor="nf-title">Announcement Title *</label>
              <input
                id="nf-title"
                className="ff-input"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Studio holiday schedule"
                maxLength={200}
                required
              />
              <span className="ff-field-hint" style={{ textAlign: 'right' }}>
                {title.length}/200 characters
              </span>
            </div>

            <div className="ff-field">
              <label htmlFor="nf-message">Your Message *</label>
              <textarea
                id="nf-message"
                className="ff-textarea"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Write your announcement here. Keep your members updated about important studio news..."
                rows={6}
                required
              />
            </div>

            <div className="ff-toggle-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="ff-stat-icon tone-blue" style={{ width: '34px', height: '34px' }}>
                  <MailIcon size={16} />
                </span>
                <div className="ff-toggle-card-copy">
                  <strong>Send via email</strong>
                  <span>Deliver this announcement to members&apos; inboxes.</span>
                </div>
              </div>
              <label className="ff-switch">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(event) => setSendEmail(event.target.checked)}
                />
                <span className="ff-switch-slider" />
              </label>
            </div>

            <button
              type="submit"
              className="ff-btn ff-btn-primary"
              disabled={sending || recipients.length === 0}
              style={{ width: '100%', minHeight: '44px' }}
            >
              <SendIcon size={15} />
              {sending ? 'Sending announcement...' : 'Send Announcement'}
            </button>

            <span className="ff-field-hint" style={{ textAlign: 'center' }}>
              {sendEmail
                ? 'An in-app notification and email will be created for each recipient.'
                : 'An in-app notification will be created without sending emails.'}
            </span>
          </form>
        </Card>

        <Card
          eyebrow="02 / Audience"
          title="Choose Recipients"
          subtitle="Decide who should receive this announcement."
          headerRight={
            <StatusBadge
              status="NEW"
              label={`${sendToAll ? recipients.length : selectedClients.length} ${sendToAll ? 'All' : 'Selected'}`}
            />
          }
        >
          <div className="ff-page-stack" style={{ gap: '14px' }}>
            <div className="ff-audience-modes">
              <button
                type="button"
                className={`ff-audience-card ${sendToAll ? 'is-active' : ''}`}
                onClick={() => setSendToAll(true)}
              >
                <span className="ff-radio-dot" />
                <div className="ff-toggle-card-copy">
                  <strong>All Active Members</strong>
                  <span>Send to all {recipients.length} eligible clients</span>
                </div>
              </button>

              <button
                type="button"
                className={`ff-audience-card ${!sendToAll ? 'is-active' : ''}`}
                onClick={() => setSendToAll(false)}
              >
                <span className="ff-radio-dot" />
                <div className="ff-toggle-card-copy">
                  <strong>Choose Members</strong>
                  <span>Select individual recipients</span>
                </div>
              </button>
            </div>

            {!sendToAll ? (
              <div className="ff-page-stack" style={{ gap: '10px' }}>
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Search name or email..."
                />

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12px',
                    color: 'var(--ff-text-muted)',
                  }}
                >
                  <span>{filteredRecipients.length} members</span>
                  <button
                    type="button"
                    className="ff-link-btn"
                    onClick={selectAllVisible}
                  >
                    {filteredRecipients.length > 0 &&
                    filteredRecipients.every((client) =>
                      selectedClients.includes(client.clientId)
                    )
                      ? 'Deselect visible'
                      : 'Select visible'}
                  </button>
                </div>

                <div className="ff-audience-list">
                  {filteredRecipients.length === 0 ? (
                    <div className="ff-chart-empty" style={{ padding: '20px' }}>
                      No matching members found.
                    </div>
                  ) : (
                    filteredRecipients.map((client) => (
                      <label className="ff-audience-row" key={client.clientId}>
                        <input
                          type="checkbox"
                          checked={selectedClients.includes(client.clientId)}
                          onChange={() => toggleClient(client.clientId)}
                        />
                        <span className="ff-avatar-badge" style={{ width: '32px', height: '32px' }}>
                          {client.fullName?.charAt(0)?.toUpperCase() || '?'}
                        </span>
                        <span className="ff-list-main">
                          <strong>{client.fullName}</strong>
                          <span>{client.email}</span>
                        </span>
                        {selectedClients.includes(client.clientId) && (
                          <CheckIcon size={15} />
                        )}
                      </label>
                    ))
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12px',
                    color: 'var(--ff-text-muted)',
                  }}
                >
                  <span>{selectedClients.length} selected</span>
                  <button
                    type="button"
                    className="ff-link-btn"
                    onClick={() => setSelectedClients([])}
                    disabled={selectedClients.length === 0}
                  >
                    Clear Selection
                  </button>
                </div>
              </div>
            ) : (
              <AlertBanner
                type="success"
                title="Everyone is included"
                message="Your announcement will reach all eligible active client accounts."
              />
            )}
          </div>
        </Card>
      </section>

      {result && (
        <Card
          eyebrow="Delivery Report"
          title="Announcement Sent"
          subtitle="Here is the summary of your latest announcement."
          headerRight={<StatusBadge status="SENT" label="Completed" />}
        >
          <section className="ff-stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
            <StatCard label="Total Recipients" value={result.totalRecipients} tone="blue" />
            <StatCard label="Created" value={result.notificationsCreated} tone="purple" />
            <StatCard label="Emails Sent" value={result.emailsSent} tone="green" />
            <StatCard label="Emails Failed" value={result.emailsFailed} tone="red" />
            <StatCard label="Not Requested" value={result.emailsNotRequested} tone="amber" />
          </section>
        </Card>
      )}

      <Card
        eyebrow="Activity"
        title="Announcement History"
        subtitle="Review sent messages and their individual delivery status."
      >
        <div className="ff-toolbar">
          <div className="ff-toolbar-left">
            <SearchInput
              value={historySearch}
              onChange={(value) => {
                setHistorySearch(value)
                setPage(1)
              }}
              placeholder="Search title, message or recipient..."
            />
            <FilterPills
              value={historyFilter}
              onChange={(value) => {
                setHistoryFilter(value)
                setPage(1)
              }}
              options={[
                { value: 'ALL', label: 'All', count: history.length },
                { value: 'UNREAD', label: 'Unread', count: unreadCount },
                { value: 'FAILED', label: 'Failed Email', count: failedCount },
              ]}
            />
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <EmptyState
            icon={<MailIcon size={22} />}
            title="No announcements found"
            description="Sent announcements matching your filter will appear here."
          />
        ) : (
          <>
            <div>
              {paginatedHistory.map((item) => (
                <article className="ff-history-item" key={item.id}>
                  <div className="ff-avatar-badge">
                    {item.recipientName?.charAt(0)?.toUpperCase() || '?'}
                  </div>

                  <div className="ff-history-body">
                    <div className="ff-history-top">
                      <strong>{item.title}</strong>
                      <time>{formatDate(item.sentAt || item.createdAt)}</time>
                    </div>

                    <div className="ff-cell-sub">
                      To: {item.recipientName} · {item.recipientEmail}
                    </div>

                    <p className="ff-history-message">{item.message}</p>

                    {item.emailError && (
                      <div style={{ marginBottom: '10px' }}>
                        <AlertBanner type="error" message={`Email error: ${item.emailError}`} />
                      </div>
                    )}

                    <div className="ff-row-actions">
                      <StatusBadge
                        status={item.emailStatus || 'UNKNOWN'}
                        label={`Email: ${item.emailStatus?.replaceAll('_', ' ') || 'UNKNOWN'}`}
                      />
                      <StatusBadge
                        status={item.read ? 'READ' : 'UNREAD'}
                        label={item.read ? 'Read' : 'Unread'}
                      />
                      {!item.read && (
                        <button
                          type="button"
                          className="ff-btn ff-btn-soft ff-btn-sm"
                          disabled={markingId === item.id}
                          onClick={() => handleMarkAsRead(item.id)}
                        >
                          {markingId === item.id ? 'Updating...' : 'Mark as Read'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <Pagination
              currentPage={safePage}
              totalItems={filteredHistory.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>
    </div>
  )
}

export default NotificationsPage
