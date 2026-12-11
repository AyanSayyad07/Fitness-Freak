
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
    month: '2-digit',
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
      const [
        paymentData,
        pendingMemberships,
        activeMemberships,
      ] = await Promise.all([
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
      amount: membership
        ? String(membership.remainingAmount)
        : '',
    }))
  }

  function openPaymentForm() {
    setError('')
    setSuccess('')
    setForm({
      ...emptyForm,
      membershipId: payableMemberships[0]?.id || '',
      amount: payableMemberships[0]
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

    try {
      await authorizePartialPayment(credentials, membershipId)
      setSuccess('Partial payment authorized. Membership is now active.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to authorize partial payment.')
    }
  }

  const filteredPayments = payments.filter((payment) => {
    const searchText = search.toLowerCase()

    const matchesSearch =
      (payment.clientName || '').toLowerCase().includes(searchText) ||
      (payment.transactionReference || '').toLowerCase().includes(searchText) ||
      (payment.paymentMethod || '').toLowerCase().includes(searchText)

    const matchesStatus =
      statusFilter === 'ALL' ||
      payment.paymentStatus === statusFilter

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

  const pendingCount = payments.filter(
    (payment) => payment.paymentStatus === 'PENDING'
  ).length

  return (
    <div className="payments-page">
      <div className="payments-toolbar">
        <div>
          <h2>Payment Management</h2>
          <p>Record payments and track client outstanding balances.</p>
        </div>

        <button
          className="add-client-button"
          onClick={openPaymentForm}
          disabled={payableMemberships.length === 0}
        >
          + Record Payment
        </button>
      </div>

      {error && <div className="clients-error">{error}</div>}
      {success && <div className="clients-success">{success}</div>}

      <section className="payments-stats">
        <div className="payment-stat-card">
          <span>Total Collected</span>
          <strong>{formatCurrency(totalCollected)}</strong>
          <small>Completed payment records</small>
        </div>

        <div className="payment-stat-card">
          <span>Outstanding Balance</span>
          <strong>{formatCurrency(totalOutstanding)}</strong>
          <small>Across pending and active memberships</small>
        </div>

        <div className="payment-stat-card">
          <span>Completed Payments</span>
          <strong>{completedCount}</strong>
          <small>Successful payment records</small>
        </div>

        <div className="payment-stat-card">
          <span>Pending Payments</span>
          <strong>{pendingCount}</strong>
          <small>Payment records awaiting completion</small>
        </div>
      </section>

      <section className="panel payments-panel">
        <div className="payments-section-header">
          <div>
            <h3>Payment History</h3>
            <p>{filteredPayments.length} payment records</p>
          </div>

          <input
            className="clients-search"
            type="search"
            placeholder="Search client, reference or method..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="payment-status-filters">
          {['ALL', 'COMPLETED', 'PENDING', 'FAILED', 'REFUNDED'].map(
            (status) => (
              <button
                key={status}
                className={statusFilter === status ? 'active' : ''}
                onClick={() => setStatusFilter(status)}
              >
                {status === 'ALL'
                  ? 'All'
                  : status.charAt(0) + status.slice(1).toLowerCase()}
              </button>
            )
          )}
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Loading payments...</p>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="empty-state">
            {statusFilter === 'PENDING' ? (
              <>
                <strong>No pending payment records yet</strong>
                <p>
                  A membership can have an unpaid balance without a payment
                  record being pending. Check the Membership Outstanding
                  Balances section below to view unpaid amounts and record
                  payments.
                </p>
              </>
            ) : (
              <>
                <strong>No payment records found</strong>
                <p>
                  Payments matching this filter will appear here after they
                  are recorded.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="clients-table-wrapper">
            <table className="clients-table payments-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Amount</th>
                  <th>Payment Method</th>
                  <th>Reference</th>
                  <th>Received By</th>
                  <th>Payment Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td>
                      <strong>{payment.clientName || '-'}</strong>
                    </td>
                    <td>
                      <strong>{formatCurrency(payment.amount)}</strong>
                    </td>
                    <td>{payment.paymentMethod?.replace('_', ' ') || '-'}</td>
                    <td>{payment.transactionReference || '-'}</td>
                    <td>{payment.receivedByName || '-'}</td>
                    <td>{formatDate(payment.paymentDate)}</td>
                    <td>
                      <span
                        className={`status-badge status-${payment.paymentStatus?.toLowerCase()}`}
                      >
                        {payment.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel outstanding-panel">
        <div className="payments-section-header">
          <div>
            <h3>Membership Outstanding Balances</h3>
            <p>Memberships with unpaid amounts</p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Loading memberships...</p>
          </div>
        ) : payableMemberships.length === 0 ? (
          <div className="empty-state">
            <strong>No outstanding balances</strong>
            <p>All current membership fees have been paid.</p>
          </div>
        ) : (
          <div className="clients-table-wrapper">
            <table className="clients-table payments-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Membership Plan</th>
                  <th>Total Fee</th>
                  <th>Paid</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {payableMemberships.map((membership) => (
                  <tr key={membership.id}>
                    <td>
                      <strong>{membership.clientName}</strong>
                    </td>
                    <td>{membership.planName}</td>
                    <td>{formatCurrency(membership.totalAmount)}</td>
                    <td>{formatCurrency(membership.paidAmount)}</td>
                    <td className="payment-balance-due">
                      {formatCurrency(membership.remainingAmount)}
                    </td>
                    <td>
                      <span
                        className={`status-badge status-${membership.status.toLowerCase()}`}
                      >
                        {membership.status}
                      </span>
                    </td>
                    <td>
                      <div className="payment-row-actions">
                        <button
                          className="record-small-button"
                          onClick={() => {
                            setForm({
                              ...emptyForm,
                              membershipId: membership.id,
                              amount: String(membership.remainingAmount),
                            })
                            setError('')
                            setSuccess('')
                            setShowForm(true)
                          }}
                        >
                          Record Payment
                        </button>

                        {membership.status === 'PENDING' &&
                          Number(membership.paidAmount) > 0 && (
                            <button
                              className="authorize-small-button"
                              onClick={() => handleAuthorize(membership.id)}
                            >
                              Authorize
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
        <div className="client-modal-overlay">
          <form
            className="client-form payment-form"
            onSubmit={handleRecordPayment}
          >
            <div className="client-form-header">
              <div>
                <h2>Record Payment</h2>
                <p>Enter the payment details below.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            {error && <div className="clients-error">{error}</div>}

            <div className="payment-form-grid">
              <label>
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
                <div className="payment-membership-summary">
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
                    <strong>
                      {formatCurrency(selectedMembership.remainingAmount)}
                    </strong>
                  </div>
                </div>
              )}

              <label>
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

              <label>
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

              <label>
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

              <label className="payment-notes-field">
                Notes
                <textarea
                  rows="3"
                  maxLength="2000"
                  value={form.notes}
                  onChange={(event) =>
                    setForm({ ...form, notes: event.target.value })
                  }
                  placeholder="Optional payment notes"
                />
              </label>
            </div>

            <div className="client-form-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="save-button"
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
