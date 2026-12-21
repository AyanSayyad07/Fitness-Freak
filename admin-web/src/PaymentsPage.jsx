
import { useEffect, useState } from 'react'
import {
  getPayments,
  getMembershipsByStatus,
  recordPayment,
  authorizePartialPayment,
} from './services/api'

const emptyForm = {
  membershipId: '',
  amount: '',
  paymentMethod: 'CASH',
  transactionReference: '',
  notes: '',
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amount || 0)
}

function formatDate(date) {
  if (!date) return '-'

  return new Date(date).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function PaymentsPage({ credentials }) {
  const [payments, setPayments] = useState([])
  const [memberships, setMemberships] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [authorizing, setAuthorizing] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [form, setForm] = useState(emptyForm)

  async function loadData() {
    setLoading(true)
    setError('')

    try {
      const [paymentData, pendingMemberships, activeMemberships] =
        await Promise.all([
          getPayments(credentials),
          getMembershipsByStatus(credentials, 'PENDING'),
          getMembershipsByStatus(credentials, 'ACTIVE'),
        ])

      setPayments(paymentData || [])
      setMemberships([
        ...(pendingMemberships || []),
        ...(activeMemberships || []),
      ])
    } catch (err) {
      setError(err.message || 'Unable to load payment information.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const payableMemberships = memberships.filter(
    (membership) =>
      Number(membership.remainingAmount) > 0 &&
      membership.status !== 'CANCELLED' &&
      membership.status !== 'EXPIRED'
  )

  const filteredPayableMemberships = payableMemberships.filter(
    (membership) => {
      const searchText = search.trim().toLowerCase()

      return (
        (membership.clientName || '').toLowerCase().includes(searchText) ||
        (membership.planName || '').toLowerCase().includes(searchText) ||
        (membership.status || '').toLowerCase().includes(searchText)
      )
    }
  )

  const selectedMembership = payableMemberships.find(
    (membership) => membership.id === form.membershipId
  )

  function handleMembershipChange(event) {
    const membershipId = event.target.value
    const membership = payableMemberships.find(
      (item) => item.id === membershipId
    )

    setForm((previous) => ({
      ...previous,
      membershipId,
      amount: membership ? String(membership.remainingAmount) : '',
    }))
  }

  function openPaymentForm(membership = null) {
    setError('')
    setSuccess('')

    setForm({
      ...emptyForm,
      membershipId: membership?.id || payableMemberships[0]?.id || '',
      amount: membership
        ? String(membership.remainingAmount)
        : payableMemberships[0]
          ? String(payableMemberships[0].remainingAmount)
          : '',
    })

    setShowForm(true)
  }

  async function handleRecordPayment(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!form.membershipId) {
      setError('Please select a membership.')
      return
    }

    const amount = Number(form.amount)

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid payment amount.')
      return
    }

    if (
      selectedMembership &&
      amount > Number(selectedMembership.remainingAmount)
    ) {
      setError('Payment cannot exceed the outstanding balance.')
      return
    }

    setSaving(true)

    try {
      await recordPayment(credentials, {
        membershipId: form.membershipId,
        amount,
        paymentMethod: form.paymentMethod,
        transactionReference: form.transactionReference.trim(),
        notes: form.notes.trim(),
      })

      setShowForm(false)
      setForm(emptyForm)
      setSuccess('Payment recorded successfully.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to record payment.')
    } finally {
      setSaving(false)
    }
  }

  async function handleAuthorize(membershipId) {
    const confirmed = window.confirm(
      'Are you sure you want to authorize this partially paid membership?'
    )

    if (!confirmed) return

    setError('')
    setSuccess('')
    setAuthorizing(membershipId)

    try {
      await authorizePartialPayment(credentials, membershipId)
      setSuccess('Partial payment authorized. Membership is now active.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to authorize partial payment.')
    } finally {
      setAuthorizing('')
    }
  }

  const filteredPayments = payments.filter((payment) => {
    const searchText = search.trim().toLowerCase()

    const matchesSearch =
      (payment.clientName || '').toLowerCase().includes(searchText) ||
      (payment.transactionReference || '').toLowerCase().includes(searchText) ||
      (payment.paymentMethod || '').toLowerCase().includes(searchText)

    const matchesStatus =
      statusFilter === 'ALL' || payment.paymentStatus === statusFilter

    return matchesSearch && matchesStatus
  })

  const totalCollected = payments
    .filter((payment) => payment.paymentStatus === 'COMPLETED')
    .reduce((total, payment) => total + Number(payment.amount || 0), 0)

  const totalOutstanding = memberships.reduce(
    (total, membership) =>
      total + Number(membership.remainingAmount || 0),
    0
  )

  const completedCount = payments.filter(
    (payment) => payment.paymentStatus === 'COMPLETED'
  ).length

  const pendingCount = memberships.filter(
    (membership) => membership.status === 'PENDING'
  ).length

  return (
    <div className="payments-page payments-modern">
      <div className="payments-page-header">
        <div>
          <span className="payments-eyebrow">FINANCE OVERVIEW</span>
          <h2>Payments</h2>
          <p>Manage collections, record payments and track outstanding balances.</p>
        </div>

        <button
          className="payments-primary-button"
          onClick={() => openPaymentForm()}
          disabled={payableMemberships.length === 0}
        >
          <span>＋</span> Record Payment
        </button>
      </div>

      {error && <div className="payments-alert payments-alert-error">{error}</div>}

      {success && (
        <div className="payments-alert payments-alert-success">{success}</div>
      )}

      <section className="payments-summary-grid">
        <div className="payments-summary-card">
          <div className="payments-summary-top">
            <span className="payments-summary-icon collected-icon">₹</span>
            <span className="payments-summary-label">Total Collected</span>
          </div>
          <strong>{formatCurrency(totalCollected)}</strong>
          <small>From completed payment records</small>
        </div>

        <div className="payments-summary-card">
          <div className="payments-summary-top">
            <span className="payments-summary-icon outstanding-icon">◷</span>
            <span className="payments-summary-label">Outstanding Balance</span>
          </div>
          <strong>{formatCurrency(totalOutstanding)}</strong>
          <small>Across pending and active memberships</small>
        </div>

        <div className="payments-summary-card">
          <div className="payments-summary-top">
            <span className="payments-summary-icon completed-icon">✓</span>
            <span className="payments-summary-label">Completed Payments</span>
          </div>
          <strong>{completedCount}</strong>
          <small>Successful payment records</small>
        </div>

        <div className="payments-summary-card">
          <div className="payments-summary-top">
            <span className="payments-summary-icon pending-icon">⌛</span>
            <span className="payments-summary-label">Pending Memberships</span>
          </div>
          <strong>{pendingCount}</strong>
          <small>Memberships awaiting payment authorization</small>
        </div>
      </section>

      <section className="payments-section">
        <div className="payments-section-heading">
          <div>
            <h3>Payment History</h3>
            <p>{filteredPayments.length} payment records found</p>
          </div>

          <div className="payments-search-box">
            <span>⌕</span>
            <input
              type="search"
              placeholder="Search client, reference or method..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        <div className="payments-filter-row">
          {['ALL', 'COMPLETED', 'PENDING', 'FAILED', 'REFUNDED'].map(
            (status) => (
              <button
                key={status}
                className={`payments-filter-button ${
                  statusFilter === status ? 'selected' : ''
                }`}
                onClick={() => setStatusFilter(status)}
              >
                {status === 'ALL'
                  ? 'All Payments'
                  : status === 'PENDING'
                    ? 'Pending Transactions'
                    : status.charAt(0) + status.slice(1).toLowerCase()}
              </button>
            )
          )}
        </div>

        {loading ? (
          <div className="payments-empty-state">
            <p>Loading payments...</p>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="payments-empty-state">
            <span className="payments-empty-icon">₹</span>
            <strong>
              {statusFilter === 'PENDING'
                ? 'No pending transactions found'
                : 'No payment records found'}
            </strong>
            <p>
              {statusFilter === 'PENDING'
                ? 'There are currently no payment transactions awaiting completion. Memberships with unpaid balances are listed separately under Outstanding Balances.'
                : 'Payments matching your search or filter will appear here.'}
            </p>
          </div>
        ) : (
          <div className="payments-table-wrapper">
            <table className="payments-modern-table">
              <thead>
                <tr>
                  <th>CLIENT</th>
                  <th>AMOUNT</th>
                  <th>METHOD</th>
                  <th>REFERENCE</th>
                  <th>RECEIVED BY</th>
                  <th>PAYMENT DATE</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td>
                      <strong className="payments-client-name">
                        {payment.clientName || '-'}
                      </strong>
                    </td>
                    <td>
                      <strong className="payments-amount">
                        {formatCurrency(payment.amount)}
                      </strong>
                    </td>
                    <td>
                      {payment.paymentMethod?.replace('_', ' ') || '-'}
                    </td>
                    <td>{payment.transactionReference || '-'}</td>
                    <td>{payment.receivedByName || '-'}</td>
                    <td>{formatDate(payment.paymentDate)}</td>
                    <td>
                      <span
                        className={`payments-status status-${payment.paymentStatus?.toLowerCase()}`}
                      >
                        {payment.paymentStatus || '-'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="payments-section payments-outstanding-section">
        <div className="payments-section-heading">
          <div>
            <h3>Outstanding Balances</h3>
            <p>Memberships that still have an unpaid amount</p>
          </div>
          <span className="payments-outstanding-count">
            {filteredPayableMemberships.length} memberships
          </span>
        </div>

        {loading ? (
          <div className="payments-empty-state">
            <p>Loading memberships...</p>
          </div>
        ) : filteredPayableMemberships.length === 0 ? (
          <div className="payments-empty-state">
            <span className="payments-empty-icon">
              {payableMemberships.length === 0 ? '✓' : '⌕'}
            </span>
            <strong>
              {payableMemberships.length === 0
                ? 'All caught up!'
                : 'No matching outstanding balances'}
            </strong>
            <p>
              {payableMemberships.length === 0
                ? 'There are no outstanding membership balances right now.'
                : 'No outstanding memberships match your current search.'}
            </p>
          </div>
        ) : (
          <div className="payments-table-wrapper">
            <table className="payments-modern-table outstanding-table">
              <thead>
                <tr>
                  <th>CLIENT</th>
                  <th>MEMBERSHIP PLAN</th>
                  <th>TOTAL FEE</th>
                  <th>PAID</th>
                  <th>BALANCE DUE</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayableMemberships.map((membership) => (
                  <tr key={membership.id}>
                    <td>
                      <strong className="payments-client-name">
                        {membership.clientName}
                      </strong>
                    </td>
                    <td>{membership.planName}</td>
                    <td>{formatCurrency(membership.totalAmount)}</td>
                    <td>{formatCurrency(membership.paidAmount)}</td>
                    <td>
                      <strong className="payments-balance-due">
                        {formatCurrency(membership.remainingAmount)}
                      </strong>
                    </td>
                    <td>
                      <span
                        className={`payments-status status-${membership.status.toLowerCase()}`}
                      >
                        {membership.status}
                      </span>
                    </td>
                    <td>
                      <div className="payments-row-actions">
                        <button
                          className="payments-record-button"
                          onClick={() => openPaymentForm(membership)}
                        >
                          Record
                        </button>

                        {membership.status === 'PENDING' &&
                          Number(membership.paidAmount) > 0 && (
                            <button
                              className="payments-authorize-button"
                              onClick={() => handleAuthorize(membership.id)}
                              disabled={authorizing === membership.id}
                            >
                              {authorizing === membership.id
                                ? 'Authorizing...'
                                : 'Authorize'}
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

      {showForm && (
        <div
          className="payments-modal-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowForm(false)
            }
          }}
        >
          <form className="payments-modal" onSubmit={handleRecordPayment}>
            <div className="payments-modal-header">
              <div>
                <span className="payments-eyebrow">PAYMENT ENTRY</span>
                <h2>Record Payment</h2>
                <p>Enter the amount received from the client.</p>
              </div>
              <button
                type="button"
                className="payments-modal-close"
                onClick={() => setShowForm(false)}
                disabled={saving}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {error && (
              <div className="payments-alert payments-alert-error">
                {error}
              </div>
            )}

            <div className="payments-form-content">
              <label className="payments-form-field payments-full-field">
                Membership
                <select
                  value={form.membershipId}
                  onChange={handleMembershipChange}
                  required
                >
                  <option value="">Select membership</option>
                  {payableMemberships.map((membership) => (
                    <option key={membership.id} value={membership.id}>
                      {membership.clientName} - {membership.planName} (
                      {formatCurrency(membership.remainingAmount)} due)
                    </option>
                  ))}
                </select>
              </label>

              {selectedMembership && (
                <div className="payments-membership-summary">
                  <div>
                    <span>Total Fee</span>
                    <strong>
                      {formatCurrency(selectedMembership.totalAmount)}
                    </strong>
                  </div>
                  <div>
                    <span>Already Paid</span>
                    <strong>
                      {formatCurrency(selectedMembership.paidAmount)}
                    </strong>
                  </div>
                  <div>
                    <span>Balance Due</span>
                    <strong className="payments-balance-due">
                      {formatCurrency(selectedMembership.remainingAmount)}
                    </strong>
                  </div>
                </div>
              )}

              <label className="payments-form-field">
                Payment Amount (₹)
                <input
                  type="number"
                  min="0.01"
                  max={selectedMembership?.remainingAmount || undefined}
                  step="0.01"
                  value={form.amount}
                  onChange={(event) =>
                    setForm({ ...form, amount: event.target.value })
                  }
                  placeholder="Enter amount"
                  required
                />
              </label>

              <label className="payments-form-field">
                Payment Method
                <select
                  value={form.paymentMethod}
                  onChange={(event) =>
                    setForm({ ...form, paymentMethod: event.target.value })
                  }
                  required
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI (manually received)</option>
                  <option value="CARD">Card</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>

              <label className="payments-form-field payments-full-field">
                Transaction Reference
                <input
                  type="text"
                  maxLength="255"
                  value={form.transactionReference}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      transactionReference: event.target.value,
                    })
                  }
                  placeholder="Optional transaction ID"
                />
              </label>

              <label className="payments-form-field payments-full-field">
                Notes
                <textarea
                  rows="3"
                  maxLength="2000"
                  value={form.notes}
                  onChange={(event) =>
                    setForm({ ...form, notes: event.target.value })
                  }
                  placeholder="Add any additional payment notes..."
                />
              </label>
            </div>

            <div className="payments-modal-actions">
              <button
                type="button"
                className="payments-cancel-button"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="payments-primary-button"
                disabled={saving || !form.membershipId}
              >
                {saving ? 'Recording...' : 'Record Payment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default PaymentsPage
