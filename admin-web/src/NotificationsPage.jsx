
import { useEffect, useState } from 'react'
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
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [sendEmail, setSendEmail] = useState(true)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [result, setResult] = useState(null)

  async function loadData() {
    setLoading(true)
    setError('')

    try {
      const [recipientData, historyData] = await Promise.all([
        getNotificationRecipients(credentials),
        getNotificationHistory(credentials),
      ])

      setRecipients(recipientData || [])
      setHistory(historyData || [])
    } catch (err) {
      setError(err.message || 'Failed to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [credentials])

  function toggleClient(clientId) {
    setSelectedClients((current) =>
      current.includes(clientId)
        ? current.filter((id) => id !== clientId)
        : [...current, clientId]
    )
  }

  async function handleSendAnnouncement(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setResult(null)

    if (!title.trim() || !message.trim()) {
      setError('Please enter both title and message.')
      return
    }

    if (!sendToAll && selectedClients.length === 0) {
      setError('Please select at least one recipient.')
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
      setSuccess('Announcement sent successfully.')
      setTitle('')
      setMessage('')
      setSelectedClients([])
      await loadData()
    } catch (err) {
      setError(err.message || 'Failed to send announcement.')
    } finally {
      setSending(false)
    }
  }

  async function handleMarkAsRead(notificationId) {
    setError('')

    try {
      await markNotificationAsRead(credentials, notificationId)
      setHistory((current) =>
        current.map((item) =>
          item.id === notificationId ? { ...item, read: true } : item
        )
      )
    } catch (err) {
      setError(err.message || 'Failed to update notification.')
    }
  }

  const unreadCount = history.filter((item) => !item.read).length

  if (loading) {
    return (
      <div className="page-container">
        <div className="panel">Loading notifications...</div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Notifications</h1>
          <p>Send announcements and track notification delivery.</p>
        </div>
        <button className="secondary-button" onClick={loadData}>
          Refresh
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Eligible Clients</span>
          <strong>{recipients.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Announcements</span>
          <strong>{history.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Unread Notifications</span>
          <strong>{unreadCount}</strong>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h2>Compose Announcement</h2>
            <p>Send an announcement to active clients.</p>
          </div>
        </div>

        <form onSubmit={handleSendAnnouncement}>
          <div className="form-group">
            <label>Announcement Title</label>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Enter announcement title"
              maxLength={200}
              required
            />
          </div>

          <div className="form-group">
            <label>Message</label>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Write your announcement..."
              rows={5}
              required
            />
          </div>

          <div className="form-group">
            <label>Recipients</label>

            <div className="notification-option">
              <label>
                <input
                  type="radio"
                  checked={sendToAll}
                  onChange={() => setSendToAll(true)}
                />
                All active clients ({recipients.length})
              </label>

              <label>
                <input
                  type="radio"
                  checked={!sendToAll}
                  onChange={() => setSendToAll(false)}
                />
                Select specific clients
              </label>
            </div>
          </div>

          {!sendToAll && (
            <div className="recipient-list">
              {recipients.length === 0 ? (
                <p>No eligible clients found.</p>
              ) : (
                recipients.map((client) => (
                  <label className="recipient-item" key={client.clientId}>
                    <input
                      type="checkbox"
                      checked={selectedClients.includes(client.clientId)}
                      onChange={() => toggleClient(client.clientId)}
                    />
                    <span>
                      <strong>{client.fullName}</strong>
                      <small>{client.email}</small>
                    </span>
                  </label>
                ))
              )}
            </div>
          )}

          <div className="notification-email-option">
            <label>
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(event) => setSendEmail(event.target.checked)}
              />
              Also send announcement by email
            </label>
          </div>

          <button type="submit" disabled={sending}>
            {sending ? 'Sending...' : 'Send Announcement'}
          </button>
        </form>
      </div>

      {result && (
        <div className="panel notification-result">
          <h2>Delivery Summary</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">Total Recipients</span>
              <strong>{result.totalRecipients}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Notifications Created</span>
              <strong>{result.notificationsCreated}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Emails Sent</span>
              <strong>{result.emailsSent}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Emails Failed</span>
              <strong>{result.emailsFailed}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Emails Not Requested</span>
              <strong>{result.emailsNotRequested}</strong>
            </div>
          </div>
        </div>
      )}

      <div className="panel">
        <div className="panel-header">
          <div>
            <h2>Announcement History</h2>
            <p>Previously sent announcements and email delivery status.</p>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="empty-state">
            No announcements have been sent yet.
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Announcement</th>
                  <th>Email Status</th>
                  <th>Date</th>
                  <th>Read Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.recipientName}</strong>
                      <small className="table-subtext">
                        {item.recipientEmail}
                      </small>
                    </td>
                    <td>
                      <strong>{item.title}</strong>
                      <small className="table-subtext">
                        {item.message}
                      </small>
                    </td>
                    <td>
                      <span
                        className={`notification-status ${item.emailStatus?.toLowerCase()}`}
                      >
                        {item.emailStatus}
                      </span>
                      {item.emailError && (
                        <small className="table-subtext">
                          {item.emailError}
                        </small>
                      )}
                    </td>
                    <td>
                      {item.sentAt
                        ? new Date(item.sentAt).toLocaleString()
                        : new Date(item.createdAt).toLocaleString()}
                    </td>
                    <td>
                      {item.read ? (
                        <span className="notification-status sent">Read</span>
                      ) : (
                        <button
                          className="secondary-button"
                          onClick={() => handleMarkAsRead(item.id)}
                        >
                          Mark as read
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
    </div>
  )
}

export default NotificationsPage
