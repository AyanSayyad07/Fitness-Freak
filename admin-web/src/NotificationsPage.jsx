
import { useEffect, useMemo, useState } from 'react'
import {
  getNotificationRecipients,
  getNotificationHistory,
  sendAnnouncement,
  markNotificationAsRead,
} from './services/api'

function NotificationsPage({ credentials }) {
  const [recipients, setRecipients] = useState([])
  const [history, setHistory] = useState([])
  const [selectedClients, setSelectedClients] = useState([])
  const [sendToAll, setSendToAll] = useState(true)
  const [search, setSearch] = useState('')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [sendEmail, setSendEmail] = useState(true)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [markingId, setMarkingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [result, setResult] = useState(null)

  async function loadData(showLoader = true) {
    if (showLoader) setLoading(true)
    setError('')

    try {
      const [recipientData, historyData] = await Promise.all([
        getNotificationRecipients(credentials),
        getNotificationHistory(credentials),
      ])

      setRecipients(recipientData || [])
      setHistory(historyData || [])
    } catch (err) {
      setError(err.message || 'Unable to load notifications.')
    } finally {
      if (showLoader) setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [credentials])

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
      setSuccess('Your announcement has been sent.')
      setTitle('')
      setMessage('')
      setSelectedClients([])
      setSendToAll(true)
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
    } catch (err) {
      setError(err.message || 'Unable to update read status.')
    } finally {
      setMarkingId(null)
    }
  }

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

  if (loading) {
    return (
      <div className="notifications-page">
        <div className="notifications-loading">
          <span className="notifications-spinner" />
          Loading notifications...
        </div>
      </div>
    )
  }

  return (
    <div className="notifications-page">
      <section className="notifications-heading">
        <div>
          <div className="notifications-eyebrow">COMMUNICATION CENTER</div>
          <h2>Notifications</h2>
          <p>Keep your members informed with studio updates and announcements.</p>
        </div>
        <button
          type="button"
          className="notifications-refresh"
          onClick={() => loadData()}
        >
          <span>↻</span> Refresh
        </button>
      </section>

      {error && <div className="notifications-alert error">{error}</div>}
      {success && <div className="notifications-alert success">{success}</div>}

      <section className="notifications-metrics">
        <div className="notification-metric">
          <div className="notification-metric-icon purple">♙</div>
          <div>
            <span>Eligible members</span>
            <strong>{recipients.length}</strong>
            <small>Active client accounts</small>
          </div>
        </div>
        <div className="notification-metric">
          <div className="notification-metric-icon blue">▤</div>
          <div>
            <span>Announcements</span>
            <strong>{history.length}</strong>
            <small>Notifications created</small>
          </div>
        </div>
        <div className="notification-metric">
          <div className="notification-metric-icon green">✓</div>
          <div>
            <span>Emails delivered</span>
            <strong>{sentCount}</strong>
            <small>Successful deliveries</small>
          </div>
        </div>
        <div className="notification-metric">
          <div className="notification-metric-icon orange">◷</div>
          <div>
            <span>Unread</span>
            <strong>{unreadCount}</strong>
            <small>{failedCount} email failures</small>
          </div>
        </div>
      </section>

      <section className="notifications-compose-layout">
        <div className="notifications-card composer-card">
          <div className="notifications-card-heading">
            <div>
              <span className="notifications-step">01 / COMPOSE</span>
              <h3>Create announcement</h3>
              <p>Write a message to share with your members.</p>
            </div>
            <div className="composer-heading-icon">✎</div>
          </div>

          <form onSubmit={handleSendAnnouncement}>
            <div className="notification-field">
              <label htmlFor="announcement-title">Announcement title</label>
              <input
                id="announcement-title"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Studio holiday schedule"
                maxLength={200}
                required
              />
              <small>{title.length}/200 characters</small>
            </div>

            <div className="notification-field">
              <label htmlFor="announcement-message">Your message</label>
              <textarea
                id="announcement-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Write your announcement here. Keep your members updated about important studio news..."
                rows={7}
                required
              />
            </div>

            <div className="notification-email-toggle">
              <div className="email-toggle-icon">✉</div>
              <div className="email-toggle-copy">
                <strong>Send via email</strong>
                <span>Deliver this announcement to members' inboxes.</span>
              </div>
              <label className="notification-switch">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(event) => setSendEmail(event.target.checked)}
                />
                <span className="notification-switch-slider" />
              </label>
            </div>

            <button
              type="submit"
              className="notification-send-button"
              disabled={sending || recipients.length === 0}
            >
              {sending ? 'Sending announcement...' : 'Send announcement'}
              <span>→</span>
            </button>
            <p className="notification-form-note">
              {sendEmail
                ? 'An in-app notification and email will be created for each recipient.'
                : 'An in-app notification will be created without sending emails.'}
            </p>
          </form>
        </div>

        <div className="notifications-card recipients-card">
          <div className="notifications-card-heading">
            <div>
              <span className="notifications-step">02 / AUDIENCE</span>
              <h3>Choose recipients</h3>
              <p>Decide who should receive this announcement.</p>
            </div>
            <div className="recipient-count">
              {sendToAll ? recipients.length : selectedClients.length}
              <span>{sendToAll ? 'ALL' : 'SELECTED'}</span>
            </div>
          </div>

          <div className="recipient-mode-options">
            <button
              type="button"
              className={sendToAll ? 'recipient-mode active' : 'recipient-mode'}
              onClick={() => setSendToAll(true)}
            >
              <span className="recipient-mode-radio" />
              <span>
                <strong>All active members</strong>
                <small>Send to all {recipients.length} eligible clients</small>
              </span>
            </button>

            <button
              type="button"
              className={!sendToAll ? 'recipient-mode active' : 'recipient-mode'}
              onClick={() => setSendToAll(false)}
            >
              <span className="recipient-mode-radio" />
              <span>
                <strong>Choose members</strong>
                <small>Select individual recipients</small>
              </span>
            </button>
          </div>

          {!sendToAll && (
            <div className="recipient-picker">
              <div className="recipient-search">
                <span>⌕</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name or email..."
                />
              </div>

              <div className="recipient-list-heading">
                <span>{filteredRecipients.length} members</span>
                <button type="button" onClick={selectAllVisible}>
                  {filteredRecipients.length > 0 &&
                  filteredRecipients.every((client) =>
                    selectedClients.includes(client.clientId)
                  )
                    ? 'Deselect visible'
                    : 'Select visible'}
                </button>
              </div>

              <div className="notification-recipient-list">
                {filteredRecipients.length === 0 ? (
                  <div className="recipient-empty">No matching members found.</div>
                ) : (
                  filteredRecipients.map((client) => (
                    <label
                      className="notification-recipient"
                      key={client.clientId}
                    >
                      <input
                        type="checkbox"
                        checked={selectedClients.includes(client.clientId)}
                        onChange={() => toggleClient(client.clientId)}
                      />
                      <span className="recipient-avatar">
                        {client.fullName?.charAt(0)?.toUpperCase() || '?'}
                      </span>
                      <span className="recipient-details">
                        <strong>{client.fullName}</strong>
                        <small>{client.email}</small>
                      </span>
                      <span className="recipient-check">✓</span>
                    </label>
                  ))
                )}
              </div>

              <div className="recipient-selection-footer">
                <span>{selectedClients.length} selected</span>
                <button
                  type="button"
                  onClick={() => setSelectedClients([])}
                  disabled={selectedClients.length === 0}
                >
                  Clear selection
                </button>
              </div>
            </div>
          )}

          {sendToAll && (
            <div className="all-recipients-note">
              <div className="all-recipients-icon">✓</div>
              <div>
                <strong>Everyone is included</strong>
                <p>Your announcement will reach all eligible active client accounts.</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {result && (
        <section className="notifications-card delivery-card">
          <div className="delivery-heading">
            <div>
              <span className="notifications-step">DELIVERY REPORT</span>
              <h3>Announcement sent</h3>
              <p>Here is the result of your latest announcement.</p>
            </div>
            <span className="delivery-success-icon">✓</span>
          </div>
          <div className="delivery-results">
            <div><span>Total recipients</span><strong>{result.totalRecipients}</strong></div>
            <div><span>Notifications created</span><strong>{result.notificationsCreated}</strong></div>
            <div><span>Emails sent</span><strong className="delivery-green">{result.emailsSent}</strong></div>
            <div><span>Emails failed</span><strong className="delivery-red">{result.emailsFailed}</strong></div>
            <div><span>Emails not requested</span><strong>{result.emailsNotRequested}</strong></div>
          </div>
        </section>
      )}

      <section className="notifications-card history-card">
        <div className="history-heading">
          <div>
            <span className="notifications-step">ACTIVITY</span>
            <h3>Announcement history</h3>
            <p>Review messages and their individual delivery status.</p>
          </div>
          <span className="history-total">{history.length} records</span>
        </div>

        {history.length === 0 ? (
          <div className="notification-history-empty">
            <div>✉</div>
            <strong>No announcements yet</strong>
            <p>Your sent announcements will appear here.</p>
          </div>
        ) : (
          <div className="notification-history-list">
            {history.map((item) => (
              <article className="notification-history-item" key={item.id}>
                <div className="history-recipient-avatar">
                  {item.recipientName?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div className="history-message">
                  <div className="history-message-top">
                    <strong>{item.title}</strong>
                    <span>{formatDate(item.sentAt || item.createdAt)}</span>
                  </div>
                  <div className="history-recipient-name">
                    To: {item.recipientName} · {item.recipientEmail}
                  </div>
                  <p>{item.message}</p>
                  {item.emailError && (
                    <div className="history-email-error">
                      Email error: {item.emailError}
                    </div>
                  )}
                  <div className="history-item-footer">
                    <span className={`history-status email-${item.emailStatus?.toLowerCase()}`}>
                      Email: {item.emailStatus?.replaceAll('_', ' ') || 'UNKNOWN'}
                    </span>
                    <span className={`history-status ${item.read ? 'read' : 'unread'}`}>
                      {item.read ? 'Read' : 'Unread'}
                    </span>
                    {!item.read && (
                      <button
                        type="button"
                        className="history-mark-read"
                        disabled={markingId === item.id}
                        onClick={() => handleMarkAsRead(item.id)}
                      >
                        {markingId === item.id ? 'Updating...' : 'Mark as read'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default NotificationsPage
