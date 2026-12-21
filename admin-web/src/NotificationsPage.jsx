
import { useEffect, useMemo, useState } from 'react'
import {
  getNotificationRecipients,
  getNotificationHistory,
  sendAnnouncement,
  markNotificationAsRead,
} from './services/api'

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

function MetricCard({ label, value, detail, icon, color }) {
  return (
    <div className="nf-metric-card">
      <div className={`nf-metric-icon ${color}`}>{icon}</div>
      <div className="nf-metric-content">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </div>
  )
}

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
    } catch (err) {
      setError(err.message || 'Unable to update read status.')
    } finally {
      setMarkingId(null)
    }
  }

  if (loading) {
    return (
      <div className="nf-page">
        <div className="nf-loading">
          <span className="nf-spinner" />
          Loading notifications...
        </div>
      </div>
    )
  }

  return (
    <div className="nf-page">
      <style>{`
        .nf-page {
          display: flex;
          flex-direction: column;
          gap: 23px;
          padding-bottom: 30px;
          color: #292a3e;
        }

        .nf-page * {
          box-sizing: border-box;
        }

        .nf-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          flex-wrap: wrap;
        }

        .nf-eyebrow {
          margin-bottom: 7px;
          color: #7057e8;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
        }

        .nf-heading h2 {
          margin: 0;
          font-size: 25px;
          font-weight: 750;
          color: #292a3e;
        }

        .nf-heading p {
          margin: 7px 0 0;
          color: #85869a;
          font-size: 13px;
        }

        .nf-refresh {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          border: 1px solid #e7e5f0;
          border-radius: 9px;
          background: #fff;
          color: #5e4acb;
          font-size: 13px;
          font-weight: 650;
          cursor: pointer;
        }

        .nf-refresh:hover {
          background: #f7f5ff;
          border-color: #cfc5ff;
        }

        .nf-refresh span {
          font-size: 18px;
        }

        .nf-alert {
          padding: 13px 16px;
          border-radius: 10px;
          font-size: 13px;
        }

        .nf-alert.error {
          color: #b83e3e;
          background: #fff0f0;
          border: 1px solid #ffdada;
        }

        .nf-alert.success {
          color: #187a4e;
          background: #eaf8f0;
          border: 1px solid #c8ebd8;
        }

        .nf-metrics {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }

        .nf-metric-card {
          display: flex;
          align-items: center;
          gap: 13px;
          min-width: 0;
          padding: 19px;
          border: 1px solid #ececf3;
          border-radius: 14px;
          background: #fff;
          box-shadow: 0 3px 12px rgba(30, 30, 60, .025);
        }

        .nf-metric-icon {
          display: grid;
          place-items: center;
          flex-shrink: 0;
          width: 43px;
          height: 43px;
          border-radius: 12px;
          font-size: 20px;
          font-weight: 700;
        }

        .nf-metric-icon.purple {
          color: #7057e8;
          background: #f0edff;
        }

        .nf-metric-icon.blue {
          color: #397bd1;
          background: #eaf3ff;
        }

        .nf-metric-icon.green {
          color: #199663;
          background: #e9f8f0;
        }

        .nf-metric-icon.orange {
          color: #d88a29;
          background: #fff3e5;
        }

        .nf-metric-content {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
        }

        .nf-metric-content span {
          color: #85869a;
          font-size: 11px;
          font-weight: 600;
        }

        .nf-metric-content strong {
          color: #292a3e;
          font-size: 24px;
          line-height: 1.2;
        }

        .nf-metric-content small {
          color: #a0a1b0;
          font-size: 10px;
        }

        .nf-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          gap: 17px;
          align-items: start;
        }

        .nf-card {
          min-width: 0;
          padding: 22px;
          border: 1px solid #ececf3;
          border-radius: 15px;
          background: #fff;
          box-shadow: 0 3px 12px rgba(30, 30, 60, .025);
        }

        .nf-card-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 23px;
        }

        .nf-step {
          display: block;
          margin-bottom: 7px;
          color: #8c7be3;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.2px;
        }

        .nf-card-heading h3,
        .nf-history-heading h3 {
          margin: 0;
          color: #303146;
          font-size: 17px;
          font-weight: 750;
        }

        .nf-card-heading p,
        .nf-history-heading p {
          margin: 6px 0 0;
          color: #9293a5;
          font-size: 12px;
          line-height: 1.5;
        }

        .nf-heading-icon {
          display: grid;
          place-items: center;
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          border-radius: 11px;
          background: #f0edff;
          color: #7057e8;
          font-size: 21px;
        }

        .nf-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 18px;
        }

        .nf-field label {
          color: #525368;
          font-size: 12px;
          font-weight: 650;
        }

        .nf-field input,
        .nf-field textarea {
          width: 100%;
          padding: 12px 13px;
          border: 1px solid #e5e5ed;
          border-radius: 9px;
          background: #fff;
          color: #303044;
          font: inherit;
          font-size: 13px;
          outline: none;
          transition: .2s;
        }

        .nf-field input:focus,
        .nf-field textarea:focus {
          border-color: #7057e8;
          box-shadow: 0 0 0 3px rgba(112, 87, 232, .09);
        }

        .nf-field textarea {
          resize: vertical;
          min-height: 145px;
          line-height: 1.6;
        }

        .nf-field input::placeholder,
        .nf-field textarea::placeholder {
          color: #b0b0bd;
        }

        .nf-field > small {
          color: #a0a1b0;
          text-align: right;
          font-size: 10px;
        }

        .nf-email-toggle {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px;
          margin-bottom: 17px;
          border: 1px solid #eeeafc;
          border-radius: 11px;
          background: #faf9ff;
        }

        .nf-email-icon {
          display: grid;
          place-items: center;
          width: 36px;
          height: 36px;
          flex-shrink: 0;
          border-radius: 10px;
          background: #eeeaff;
          color: #7057e8;
          font-size: 17px;
        }

        .nf-email-copy {
          display: flex;
          flex-direction: column;
          gap: 4px;
          flex: 1;
          min-width: 0;
        }

        .nf-email-copy strong {
          color: #45465a;
          font-size: 12px;
        }

        .nf-email-copy span {
          color: #9091a2;
          font-size: 10px;
        }

        .nf-switch {
          position: relative;
          display: inline-block;
          width: 40px;
          height: 22px;
          flex-shrink: 0;
        }

        .nf-switch input {
          width: 0;
          height: 0;
          opacity: 0;
        }

        .nf-switch-slider {
          position: absolute;
          inset: 0;
          border-radius: 20px;
          background: #d4d4df;
          cursor: pointer;
          transition: .2s;
        }

        .nf-switch-slider::before {
          position: absolute;
          content: '';
          width: 16px;
          height: 16px;
          left: 3px;
          top: 3px;
          border-radius: 50%;
          background: white;
          transition: .2s;
        }

        .nf-switch input:checked + .nf-switch-slider {
          background: #7057e8;
        }

        .nf-switch input:checked + .nf-switch-slider::before {
          transform: translateX(18px);
        }

        .nf-send-button {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 12px;
          width: 100%;
          min-height: 46px;
          border: none;
          border-radius: 10px;
          background: #7057e8;
          color: #fff;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: .2s;
        }

        .nf-send-button:hover {
          background: #5d43d2;
        }

        .nf-send-button:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .nf-send-button span {
          font-size: 18px;
        }

        .nf-form-note {
          margin: 11px 0 0;
          color: #9a9bad;
          text-align: center;
          font-size: 10px;
          line-height: 1.5;
        }

        .nf-recipient-count {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-width: 58px;
          min-height: 53px;
          padding: 6px;
          border-radius: 10px;
          background: #f3f0ff;
          color: #7057e8;
          font-size: 20px;
          font-weight: 750;
        }

        .nf-recipient-count span {
          font-size: 8px;
          letter-spacing: .7px;
        }

        .nf-recipient-modes {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .nf-recipient-mode {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 14px;
          border: 1px solid #e9e9f0;
          border-radius: 10px;
          background: #fff;
          text-align: left;
          cursor: pointer;
          transition: .2s;
        }

        .nf-recipient-mode:hover {
          border-color: #cfc5ff;
        }

        .nf-recipient-mode.active {
          border-color: #a99af4;
          background: #faf9ff;
        }

        .nf-radio {
          width: 17px;
          height: 17px;
          flex-shrink: 0;
          border: 1.5px solid #c6c6d2;
          border-radius: 50%;
        }

        .nf-recipient-mode.active .nf-radio {
          border: 5px solid #7057e8;
        }

        .nf-mode-copy {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .nf-mode-copy strong {
          color: #424357;
          font-size: 12px;
        }

        .nf-mode-copy small {
          color: #9697a7;
          font-size: 10px;
        }

        .nf-picker {
          margin-top: 17px;
          padding-top: 17px;
          border-top: 1px solid #efeff4;
        }

        .nf-search {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 0 12px;
          border: 1px solid #e7e7ef;
          border-radius: 9px;
          background: #fff;
        }

        .nf-search span {
          color: #9999ab;
          font-size: 20px;
        }

        .nf-search input {
          width: 100%;
          min-width: 0;
          padding: 11px 0;
          border: none;
          outline: none;
          color: #303044;
          font-size: 12px;
          background: transparent;
        }

        .nf-list-heading,
        .nf-selection-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 13px 0 9px;
          color: #88899b;
          font-size: 10px;
        }

        .nf-list-heading button,
        .nf-selection-footer button {
          padding: 4px 0;
          border: none;
          background: none;
          color: #7057e8;
          font-size: 10px;
          font-weight: 700;
          cursor: pointer;
        }

        .nf-selection-footer button:disabled {
          color: #b9b9c5;
          cursor: not-allowed;
        }

        .nf-recipient-list {
          max-height: 310px;
          overflow-y: auto;
          border: 1px solid #eeeef3;
          border-radius: 9px;
        }

        .nf-recipient {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 11px;
          border-bottom: 1px solid #f0f0f5;
          cursor: pointer;
        }

        .nf-recipient:last-child {
          border-bottom: none;
        }

        .nf-recipient:hover {
          background: #faf9ff;
        }

        .nf-recipient input {
          width: 15px;
          height: 15px;
          flex-shrink: 0;
          accent-color: #7057e8;
          cursor: pointer;
        }

        .nf-avatar {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #f0edff;
          color: #7057e8;
          font-size: 13px;
          font-weight: 750;
        }

        .nf-recipient-details {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
          flex: 1;
        }

        .nf-recipient-details strong {
          color: #444558;
          font-size: 11px;
        }

        .nf-recipient-details small {
          overflow: hidden;
          color: #9999a9;
          font-size: 10px;
          text-overflow: ellipsis;
        }

        .nf-recipient-check {
          color: #7057e8;
          font-size: 14px;
          opacity: 0;
        }

        .nf-recipient:has(input:checked) .nf-recipient-check {
          opacity: 1;
        }

        .nf-recipient-empty {
          padding: 25px 10px;
          color: #9999a9;
          text-align: center;
          font-size: 12px;
        }

        .nf-all-note {
          display: flex;
          gap: 12px;
          align-items: flex-start;
          margin-top: 17px;
          padding: 16px;
          border: 1px solid #d9eee2;
          border-radius: 10px;
          background: #f2fbf6;
        }

        .nf-all-note-icon {
          display: grid;
          place-items: center;
          width: 30px;
          height: 30px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #dff5e8;
          color: #188b56;
          font-weight: 800;
        }

        .nf-all-note strong {
          color: #347552;
          font-size: 12px;
        }

        .nf-all-note p {
          margin: 5px 0 0;
          color: #73917f;
          font-size: 10px;
          line-height: 1.5;
        }

        .nf-delivery {
          border: 1px solid #dcefe3;
        }

        .nf-delivery-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 19px;
        }

        .nf-delivery-heading h3 {
          margin: 0;
          color: #303146;
          font-size: 17px;
        }

        .nf-delivery-heading p {
          margin: 6px 0 0;
          color: #9293a5;
          font-size: 12px;
        }

        .nf-delivery-success {
          display: grid;
          place-items: center;
          width: 39px;
          height: 39px;
          border-radius: 50%;
          background: #e4f7eb;
          color: #188b56;
          font-size: 20px;
          font-weight: 800;
        }

        .nf-delivery-results {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 10px;
        }

        .nf-delivery-result {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 15px;
          border-radius: 10px;
          background: #f8f8fb;
        }

        .nf-delivery-result span {
          color: #85869a;
          font-size: 10px;
        }

        .nf-delivery-result strong {
          color: #333448;
          font-size: 21px;
        }

        .nf-delivery-result strong.green {
          color: #1c9b64;
        }

        .nf-delivery-result strong.red {
          color: #d75a5a;
        }

        .nf-history-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 20px;
        }

        .nf-history-total {
          padding: 7px 11px;
          border-radius: 20px;
          background: #f1efff;
          color: #7057e8;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
        }

        .nf-history-list {
          display: flex;
          flex-direction: column;
        }

        .nf-history-item {
          display: flex;
          align-items: flex-start;
          gap: 13px;
          padding: 19px 0;
          border-top: 1px solid #efeff4;
        }

        .nf-history-avatar {
          display: grid;
          place-items: center;
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #f0edff;
          color: #7057e8;
          font-size: 14px;
          font-weight: 750;
        }

        .nf-history-message {
          min-width: 0;
          flex: 1;
        }

        .nf-history-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
        }

        .nf-history-top strong {
          color: #393a4e;
          font-size: 13px;
        }

        .nf-history-top time {
          flex-shrink: 0;
          color: #9999a9;
          font-size: 10px;
        }

        .nf-history-recipient {
          margin-top: 5px;
          color: #8d8ea0;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .nf-history-text {
          margin: 10px 0;
          color: #66677b;
          font-size: 12px;
          line-height: 1.6;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .nf-email-error {
          margin: 8px 0;
          padding: 9px 11px;
          border-radius: 7px;
          background: #fff2f2;
          color: #bb4848;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .nf-history-footer {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 11px;
        }

        .nf-status {
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 700;
        }

        .nf-status.email-sent {
          color: #188b56;
          background: #eaf8f0;
        }

        .nf-status.email-failed {
          color: #c24b4b;
          background: #fff0f0;
        }

        .nf-status.email-pending,
        .nf-status.email-unknown {
          color: #b47a25;
          background: #fff6e8;
        }

        .nf-status.read {
          color: #397bd1;
          background: #eaf3ff;
        }

        .nf-status.unread {
          color: #b47a25;
          background: #fff6e8;
        }

        .nf-mark-read {
          padding: 5px 9px;
          border: 1px solid #e5e1fb;
          border-radius: 7px;
          background: #fff;
          color: #7057e8;
          font-size: 10px;
          font-weight: 650;
          cursor: pointer;
        }

        .nf-mark-read:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .nf-history-empty {
          padding: 45px 15px;
          text-align: center;
        }

        .nf-history-empty-icon {
          display: grid;
          place-items: center;
          width: 55px;
          height: 55px;
          margin: 0 auto 13px;
          border-radius: 16px;
          background: #f2efff;
          color: #7057e8;
          font-size: 25px;
        }

        .nf-history-empty strong {
          color: #444558;
          font-size: 13px;
        }

        .nf-history-empty p {
          margin: 6px 0 0;
          color: #9999a9;
          font-size: 11px;
        }

        .nf-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          min-height: 220px;
          border: 1px solid #ececf3;
          border-radius: 14px;
          background: #fff;
          color: #77788c;
          font-size: 13px;
        }

        .nf-spinner {
          width: 20px;
          height: 20px;
          border: 2px solid #e8e3ff;
          border-top-color: #7057e8;
          border-radius: 50%;
          animation: nf-spin .7s linear infinite;
        }

        @keyframes nf-spin {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 1100px) {
          .nf-metrics {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .nf-layout {
            grid-template-columns: 1fr;
          }

          .nf-delivery-results {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .nf-heading h2 {
            font-size: 22px;
          }

          .nf-metrics {
            gap: 9px;
          }

          .nf-metric-card {
            gap: 9px;
            padding: 13px;
          }

          .nf-metric-icon {
            width: 34px;
            height: 34px;
            font-size: 16px;
          }

          .nf-metric-content strong {
            font-size: 20px;
          }

          .nf-metric-content span {
            font-size: 10px;
          }

          .nf-metric-content small {
            font-size: 9px;
          }

          .nf-card {
            padding: 16px;
          }

          .nf-delivery-results {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .nf-history-top {
            flex-direction: column;
            gap: 5px;
          }

          .nf-history-top time {
            white-space: normal;
          }
        }
      `}</style>

      <section className="nf-heading">
        <div>
          <div className="nf-eyebrow">COMMUNICATION CENTER</div>
          <h2>Notifications</h2>
          <p>Keep your members informed with studio updates and announcements.</p>
        </div>

        <button
          type="button"
          className="nf-refresh"
          onClick={() => loadData()}
        >
          <span>↻</span> Refresh
        </button>
      </section>

      {error && <div className="nf-alert error">{error}</div>}
      {success && <div className="nf-alert success">{success}</div>}

      <section className="nf-metrics">
        <MetricCard
          label="Eligible Members"
          value={recipients.length}
          detail="Active client accounts"
          icon="♙"
          color="purple"
        />
        <MetricCard
          label="Announcements"
          value={history.length}
          detail="Notifications created"
          icon="▤"
          color="blue"
        />
        <MetricCard
          label="Emails Delivered"
          value={sentCount}
          detail="Successful deliveries"
          icon="✓"
          color="green"
        />
        <MetricCard
          label="Unread"
          value={unreadCount}
          detail={`${failedCount} email failures`}
          icon="◷"
          color="orange"
        />
      </section>

      <section className="nf-layout">
        <div className="nf-card">
          <div className="nf-card-heading">
            <div>
              <span className="nf-step">01 / COMPOSE</span>
              <h3>Create Announcement</h3>
              <p>Write a message to share with your members.</p>
            </div>
            <div className="nf-heading-icon">✎</div>
          </div>

          <form onSubmit={handleSendAnnouncement}>
            <div className="nf-field">
              <label htmlFor="nf-title">Announcement Title</label>
              <input
                id="nf-title"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Studio holiday schedule"
                maxLength={200}
                required
              />
              <small>{title.length}/200 characters</small>
            </div>

            <div className="nf-field">
              <label htmlFor="nf-message">Your Message</label>
              <textarea
                id="nf-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Write your announcement here. Keep your members updated about important studio news..."
                rows={7}
                required
              />
            </div>

            <div className="nf-email-toggle">
              <div className="nf-email-icon">✉</div>
              <div className="nf-email-copy">
                <strong>Send via email</strong>
                <span>Deliver this announcement to members' inboxes.</span>
              </div>
              <label className="nf-switch">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(event) => setSendEmail(event.target.checked)}
                />
                <span className="nf-switch-slider" />
              </label>
            </div>

            <button
              type="submit"
              className="nf-send-button"
              disabled={sending || recipients.length === 0}
            >
              {sending ? 'Sending announcement...' : 'Send Announcement'}
              <span>→</span>
            </button>

            <p className="nf-form-note">
              {sendEmail
                ? 'An in-app notification and email will be created for each recipient.'
                : 'An in-app notification will be created without sending emails.'}
            </p>
          </form>
        </div>

        <div className="nf-card">
          <div className="nf-card-heading">
            <div>
              <span className="nf-step">02 / AUDIENCE</span>
              <h3>Choose Recipients</h3>
              <p>Decide who should receive this announcement.</p>
            </div>
            <div className="nf-recipient-count">
              {sendToAll ? recipients.length : selectedClients.length}
              <span>{sendToAll ? 'ALL' : 'SELECTED'}</span>
            </div>
          </div>

          <div className="nf-recipient-modes">
            <button
              type="button"
              className={`nf-recipient-mode ${sendToAll ? 'active' : ''}`}
              onClick={() => setSendToAll(true)}
            >
              <span className="nf-radio" />
              <span className="nf-mode-copy">
                <strong>All Active Members</strong>
                <small>Send to all {recipients.length} eligible clients</small>
              </span>
            </button>

            <button
              type="button"
              className={`nf-recipient-mode ${!sendToAll ? 'active' : ''}`}
              onClick={() => setSendToAll(false)}
            >
              <span className="nf-radio" />
              <span className="nf-mode-copy">
                <strong>Choose Members</strong>
                <small>Select individual recipients</small>
              </span>
            </button>
          </div>

          {!sendToAll && (
            <div className="nf-picker">
              <div className="nf-search">
                <span>⌕</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name or email..."
                />
              </div>

              <div className="nf-list-heading">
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

              <div className="nf-recipient-list">
                {filteredRecipients.length === 0 ? (
                  <div className="nf-recipient-empty">
                    No matching members found.
                  </div>
                ) : (
                  filteredRecipients.map((client) => (
                    <label className="nf-recipient" key={client.clientId}>
                      <input
                        type="checkbox"
                        checked={selectedClients.includes(client.clientId)}
                        onChange={() => toggleClient(client.clientId)}
                      />
                      <span className="nf-avatar">
                        {client.fullName?.charAt(0)?.toUpperCase() || '?'}
                      </span>
                      <span className="nf-recipient-details">
                        <strong>{client.fullName}</strong>
                        <small>{client.email}</small>
                      </span>
                      <span className="nf-recipient-check">✓</span>
                    </label>
                  ))
                )}
              </div>

              <div className="nf-selection-footer">
                <span>{selectedClients.length} selected</span>
                <button
                  type="button"
                  onClick={() => setSelectedClients([])}
                  disabled={selectedClients.length === 0}
                >
                  Clear Selection
                </button>
              </div>
            </div>
          )}

          {sendToAll && (
            <div className="nf-all-note">
              <div className="nf-all-note-icon">✓</div>
              <div>
                <strong>Everyone is included</strong>
                <p>
                  Your announcement will reach all eligible active client accounts.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {result && (
        <section className="nf-card nf-delivery">
          <div className="nf-delivery-heading">
            <div>
              <span className="nf-step">DELIVERY REPORT</span>
              <h3>Announcement Sent</h3>
              <p>Here is the result of your latest announcement.</p>
            </div>
            <span className="nf-delivery-success">✓</span>
          </div>

          <div className="nf-delivery-results">
            <div className="nf-delivery-result">
              <span>Total Recipients</span>
              <strong>{result.totalRecipients}</strong>
            </div>
            <div className="nf-delivery-result">
              <span>Notifications Created</span>
              <strong>{result.notificationsCreated}</strong>
            </div>
            <div className="nf-delivery-result">
              <span>Emails Sent</span>
              <strong className="green">{result.emailsSent}</strong>
            </div>
            <div className="nf-delivery-result">
              <span>Emails Failed</span>
              <strong className="red">{result.emailsFailed}</strong>
            </div>
            <div className="nf-delivery-result">
              <span>Emails Not Requested</span>
              <strong>{result.emailsNotRequested}</strong>
            </div>
          </div>
        </section>
      )}

      <section className="nf-card">
        <div className="nf-history-heading">
          <div>
            <span className="nf-step">ACTIVITY</span>
            <h3>Announcement History</h3>
            <p>Review messages and their individual delivery status.</p>
          </div>
          <span className="nf-history-total">{history.length} records</span>
        </div>

        {history.length === 0 ? (
          <div className="nf-history-empty">
            <div className="nf-history-empty-icon">✉</div>
            <strong>No announcements yet</strong>
            <p>Your sent announcements will appear here.</p>
          </div>
        ) : (
          <div className="nf-history-list">
            {history.map((item) => (
              <article className="nf-history-item" key={item.id}>
                <div className="nf-history-avatar">
                  {item.recipientName?.charAt(0)?.toUpperCase() || '?'}
                </div>

                <div className="nf-history-message">
                  <div className="nf-history-top">
                    <strong>{item.title}</strong>
                    <time>{formatDate(item.sentAt || item.createdAt)}</time>
                  </div>

                  <div className="nf-history-recipient">
                    To: {item.recipientName} · {item.recipientEmail}
                  </div>

                  <p className="nf-history-text">{item.message}</p>

                  {item.emailError && (
                    <div className="nf-email-error">
                      Email error: {item.emailError}
                    </div>
                  )}

                  <div className="nf-history-footer">
                    <span
                      className={`nf-status email-${item.emailStatus?.toLowerCase() || 'unknown'}`}
                    >
                      Email: {item.emailStatus?.replaceAll('_', ' ') || 'UNKNOWN'}
                    </span>

                    <span className={`nf-status ${item.read ? 'read' : 'unread'}`}>
                      {item.read ? 'Read' : 'Unread'}
                    </span>

                    {!item.read && (
                      <button
                        type="button"
                        className="nf-mark-read"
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
        )}
      </section>
    </div>
  )
}

export default NotificationsPage
