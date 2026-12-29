import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getPayments,
  getMembershipsByStatus,
  recordPayment,
  authorizePartialPayment,
  refundPayment,
} from './services/api'
import {
  AttendanceIcon,
  CheckCircleIcon,
  PaymentsIcon,
  PlusIcon,
  RefreshIcon,
} from './components/Icons'
import {
  AlertBanner,
  Card,
  ConfirmDialog,
  EmptyState,
  FilterPills,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  StatCard,
  StatusBadge,
} from './components/UI'

const emptyForm = {
  membershipId: '',
  amount: '',
  paymentMethod: 'CASH',
  transactionReference: '',
  notes: '',
}

const PAGE_SIZE = 10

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

function PaymentsPage({ credentials, currentUser, onToast }) {
  const isOwner = !currentUser || currentUser.role === 'OWNER'

  const [payments, setPayments] = useState([])
  const [memberships, setMemberships] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [authorizing, setAuthorizing] = useState('')
  const [refunding, setRefunding] = useState('')
  const [authorizeTargetId, setAuthorizeTargetId] = useState(null)
  const [refundTarget, setRefundTarget] = useState(null)
  const [error, setError] = useState('')
  const [modalError, setModalError] = useState('')
  const [success, setSuccess] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [duesSearch, setDuesSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [page, setPage] = useState(1)
  const [form, setForm] = useState(emptyForm)

  const fetchPaymentsData = useCallback(async () => {
    const [paymentData, pendingMemberships, activeMemberships] =
      await Promise.all([
        getPayments(credentials),
        getMembershipsByStatus(credentials, 'PENDING'),
        getMembershipsByStatus(credentials, 'ACTIVE'),
      ])

    return {
      payments: paymentData || [],
      memberships: [
        ...(pendingMemberships || []),
        ...(activeMemberships || []),
      ],
    }
  }, [credentials])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await fetchPaymentsData()
      setPayments(data.payments)
      setMemberships(data.memberships)
    } catch (err) {
      setError(err.message || 'Unable to load payment information.')
    } finally {
      setLoading(false)
    }
  }, [fetchPaymentsData])

  useEffect(() => {
    let active = true
    fetchPaymentsData()
      .then((data) => {
        if (!active) return
        setPayments(data.payments)
        setMemberships(data.memberships)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load payment information.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchPaymentsData])

  const payableMemberships = memberships.filter(
    (membership) =>
      Number(membership.remainingAmount) > 0 &&
      membership.status !== 'CANCELLED' &&
      membership.status !== 'EXPIRED'
  )

  const filteredPayableMemberships = payableMemberships.filter((membership) => {
    const searchText = duesSearch.trim().toLowerCase()
    return (
      (membership.clientName || '').toLowerCase().includes(searchText) ||
      (membership.planName || '').toLowerCase().includes(searchText) ||
      (membership.status || '').toLowerCase().includes(searchText)
    )
  })

  const selectedMembership = payableMemberships.find(
    (membership) => membership.id === form.membershipId
  )

  function handleMembershipChange(event) {
    const membershipId = event.target.value
    const membership = payableMemberships.find((item) => item.id === membershipId)

    setForm((previous) => ({
      ...previous,
      membershipId,
      amount: membership ? String(membership.remainingAmount) : '',
    }))
  }

  function openPaymentForm(membership = null) {
    setModalError('')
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
    setModalError('')
    setSuccess('')

    if (!form.membershipId) {
      setModalError('Please select a membership.')
      return
    }

    const amount = Math.round(Number(form.amount) * 100) / 100
    const maxRemaining = selectedMembership
      ? Math.round(Number(selectedMembership.remainingAmount) * 100) / 100
      : null

    if (!Number.isFinite(amount) || amount <= 0) {
      setModalError('Enter a valid payment amount.')
      return
    }

    if (maxRemaining !== null && amount > maxRemaining) {
      setModalError('Payment cannot exceed the outstanding balance.')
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
      const msg = 'Payment recorded successfully.'
      setSuccess(msg)
      onToast?.(msg, 'success')
      await loadData()
    } catch (err) {
      setModalError(err.message || 'Unable to record payment.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmAuthorize() {
    if (!authorizeTargetId) return
    const membershipId = authorizeTargetId

    setError('')
    setSuccess('')
    setAuthorizing(membershipId)

    try {
      await authorizePartialPayment(credentials, membershipId)
      const msg = 'Partial payment authorized. Membership is now active.'
      setSuccess(msg)
      onToast?.(msg, 'success')
      setAuthorizeTargetId(null)
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to authorize partial payment.')
      setAuthorizeTargetId(null)
    } finally {
      setAuthorizing('')
    }
  }

  async function confirmRefund() {
    if (!refundTarget) return
    const paymentId = refundTarget.id

    setError('')
    setSuccess('')
    setRefunding(paymentId)

    try {
      await refundPayment(credentials, paymentId)
      const msg = `Payment of ${formatCurrency(refundTarget.amount)} refunded.`
      setSuccess(msg)
      onToast?.(msg, 'success')
      setRefundTarget(null)
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to refund payment.')
      setRefundTarget(null)
    } finally {
      setRefunding('')
    }
  }

  const filteredPayments = useMemo(() => {
    const searchText = search.trim().toLowerCase()
    return payments.filter((payment) => {
      const matchesSearch =
        (payment.clientName || '').toLowerCase().includes(searchText) ||
        (payment.transactionReference || '').toLowerCase().includes(searchText) ||
        (payment.paymentMethod || '').toLowerCase().includes(searchText)

      const matchesStatus =
        statusFilter === 'ALL' || payment.paymentStatus === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [payments, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

  const paginatedPayments = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredPayments.slice(start, start + PAGE_SIZE)
  }, [filteredPayments, safePage])

  const totalCollected = payments
    .filter((payment) => payment.paymentStatus === 'COMPLETED')
    .reduce((total, payment) => total + Number(payment.amount || 0), 0)

  const totalOutstanding = memberships.reduce(
    (total, membership) => total + Number(membership.remainingAmount || 0),
    0
  )

  const completedCount = payments.filter(
    (payment) => payment.paymentStatus === 'COMPLETED'
  ).length

  const pendingCount = memberships.filter(
    (membership) => membership.status === 'PENDING'
  ).length

  return (
    <div className="ff-page-stack">
      <PageHeader
        eyebrow="Finance Overview"
        title="Payments & Billing"
        subtitle="Manage collections, record payments, and track outstanding membership balances."
        actions={
          <>
            <button
              type="button"
              className="ff-btn ff-btn-secondary"
              onClick={loadData}
              disabled={loading}
            >
              <RefreshIcon size={15} />
              Refresh
            </button>
            <button
              type="button"
              className="ff-btn ff-btn-primary"
              onClick={() => openPaymentForm()}
              disabled={payableMemberships.length === 0}
            >
              <PlusIcon size={16} />
              Record Payment
            </button>
          </>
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
          label="Total Collected"
          value={formatCurrency(totalCollected)}
          description="From completed payment records"
          icon={<PaymentsIcon size={19} />}
          badge={{ text: `${completedCount} settled` }}
        />
        <StatCard
          label="Outstanding Balance"
          value={formatCurrency(totalOutstanding)}
          description="Across pending and active memberships"
          icon={<AttendanceIcon size={19} />}
          tone="amber"
          badge={{ text: `${payableMemberships.length} due`, tone: 'warning' }}
        />
        <StatCard
          label="Completed Payments"
          value={completedCount}
          description="Successful payment records"
          icon={<CheckCircleIcon size={19} />}
          tone="green"
          badge={{ text: 'Completed', tone: 'success' }}
        />
        <StatCard
          label="Pending Memberships"
          value={pendingCount}
          description="Awaiting payment authorization"
          icon={<PaymentsIcon size={19} />}
          tone="purple"
        />
      </section>

      <Card
        title="Payment History"
        subtitle={`${filteredPayments.length} payment records found`}
      >
        <div className="ff-toolbar">
          <div className="ff-toolbar-left">
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value)
                setPage(1)
              }}
              placeholder="Search client, reference or method..."
            />
            <FilterPills
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value)
                setPage(1)
              }}
              options={['ALL', 'COMPLETED', 'PENDING', 'FAILED', 'REFUNDED'].map(
                (status) => ({
                  value: status,
                  label:
                    status === 'ALL'
                      ? 'All'
                      : status === 'PENDING'
                        ? 'Pending'
                        : status.charAt(0) + status.slice(1).toLowerCase(),
                })
              )}
            />
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading payments..." rows={5} />
        ) : filteredPayments.length === 0 ? (
          <EmptyState
            icon={<PaymentsIcon size={22} />}
            title={
              statusFilter === 'PENDING'
                ? 'No pending transactions found'
                : 'No payment records found'
            }
            description={
              statusFilter === 'PENDING'
                ? 'There are currently no payment transactions awaiting completion. Memberships with unpaid balances are listed below under Outstanding Balances.'
                : 'Payments matching your search or filter will appear here.'
            }
          />
        ) : (
          <>
            <div className="ff-table-wrap">
              <table className="ff-table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Reference</th>
                    <th>Received By</th>
                    <th>Payment Date</th>
                    <th>Status</th>
                    {isOwner && <th>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {paginatedPayments.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        <strong style={{ color: 'var(--ff-text-primary)' }}>
                          {payment.clientName || '-'}
                        </strong>
                      </td>
                      <td
                        className="ff-money"
                        style={{
                          color:
                            payment.paymentStatus === 'REFUNDED'
                              ? 'var(--ff-text-muted)'
                              : 'var(--ff-success)',
                        }}
                      >
                        {formatCurrency(payment.amount)}
                      </td>
                      <td>{payment.paymentMethod?.replace('_', ' ') || '-'}</td>
                      <td>{payment.transactionReference || '-'}</td>
                      <td>{payment.receivedByName || '-'}</td>
                      <td>{formatDate(payment.paymentDate)}</td>
                      <td>
                        <StatusBadge status={payment.paymentStatus || 'UNKNOWN'} />
                      </td>
                      {isOwner && (
                        <td>
                          {payment.paymentStatus === 'COMPLETED' ? (
                            <button
                              type="button"
                              className="ff-btn ff-btn-danger-outline ff-btn-sm"
                              onClick={() => setRefundTarget(payment)}
                              disabled={refunding === payment.id}
                            >
                              {refunding === payment.id ? 'Refunding...' : 'Refund'}
                            </button>
                          ) : (
                            <span className="ff-cell-sub">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={safePage}
              totalItems={filteredPayments.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <Card
        title="Outstanding Balances"
        subtitle="Memberships that still have an unpaid balance"
        headerRight={
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <SearchInput
              value={duesSearch}
              onChange={setDuesSearch}
              placeholder="Search outstanding client or plan..."
            />
            <StatusBadge
              status={filteredPayableMemberships.length > 0 ? 'PENDING' : 'COMPLETED'}
              label={`${filteredPayableMemberships.length} memberships`}
            />
          </div>
        }
      >
        {loading ? (
          <LoadingState message="Loading memberships..." rows={3} />
        ) : filteredPayableMemberships.length === 0 ? (
          <EmptyState
            icon={<CheckCircleIcon size={22} />}
            title={
              payableMemberships.length === 0
                ? 'All caught up!'
                : 'No matching outstanding balances'
            }
            description={
              payableMemberships.length === 0
                ? 'There are no outstanding membership balances right now.'
                : 'No outstanding memberships match your current search.'
            }
          />
        ) : (
          <div className="ff-table-wrap">
            <table className="ff-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Membership Plan</th>
                  <th>Total Fee</th>
                  <th>Paid</th>
                  <th>Balance Due</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayableMemberships.map((membership) => (
                  <tr key={membership.id}>
                    <td>
                      <strong style={{ color: 'var(--ff-text-primary)' }}>
                        {membership.clientName}
                      </strong>
                    </td>
                    <td>{membership.planName}</td>
                    <td className="ff-money">
                      {formatCurrency(membership.totalAmount)}
                    </td>
                    <td className="ff-money" style={{ color: 'var(--ff-success)' }}>
                      {formatCurrency(membership.paidAmount)}
                    </td>
                    <td className="ff-money" style={{ color: 'var(--ff-danger)' }}>
                      {formatCurrency(membership.remainingAmount)}
                    </td>
                    <td>
                      <StatusBadge status={membership.status} />
                    </td>
                    <td>
                      <div className="ff-row-actions">
                        <button
                          type="button"
                          className="ff-btn ff-btn-primary ff-btn-sm"
                          onClick={() => openPaymentForm(membership)}
                        >
                          Record
                        </button>

                        {isOwner &&
                          membership.status === 'PENDING' &&
                          Number(membership.paidAmount) > 0 && (
                            <button
                              type="button"
                              className="ff-btn ff-btn-soft ff-btn-sm"
                              onClick={() => setAuthorizeTargetId(membership.id)}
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
      </Card>

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        eyebrow="Payment Entry"
        title="Record Payment"
        subtitle="Enter the amount received from the client."
        size="md"
        busy={saving}
      >
        <form onSubmit={handleRecordPayment}>
          {selectedMembership && (
            <div className="ff-payment-summary-strip">
              <div>
                <span>Total Fee</span>
                <strong>{formatCurrency(selectedMembership.totalAmount)}</strong>
              </div>
              <div>
                <span>Already Paid</span>
                <strong style={{ color: 'var(--ff-success)' }}>
                  {formatCurrency(selectedMembership.paidAmount)}
                </strong>
              </div>
              <div>
                <span>Balance Due</span>
                <strong style={{ color: 'var(--ff-danger)' }}>
                  {formatCurrency(selectedMembership.remainingAmount)}
                </strong>
              </div>
            </div>
          )}

          <div className="ff-form-grid">
            <div className="ff-field span-full">
              <label htmlFor="payment-membership">Membership *</label>
              <select
                id="payment-membership"
                className="ff-select"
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
            </div>

            <div className="ff-field">
              <label htmlFor="payment-amount">Payment Amount (₹) *</label>
              <input
                id="payment-amount"
                className="ff-input"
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
            </div>

            <div className="ff-field">
              <label htmlFor="payment-method">Payment Method *</label>
              <select
                id="payment-method"
                className="ff-select"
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
            </div>

            <div className="ff-field span-full">
              <label htmlFor="payment-ref">Transaction Reference</label>
              <input
                id="payment-ref"
                className="ff-input"
                type="text"
                maxLength={255}
                value={form.transactionReference}
                onChange={(event) =>
                  setForm({
                    ...form,
                    transactionReference: event.target.value,
                  })
                }
                placeholder="Optional transaction ID"
              />
            </div>

            <div className="ff-field span-full">
              <label htmlFor="payment-notes">Notes</label>
              <textarea
                id="payment-notes"
                className="ff-textarea"
                rows={3}
                maxLength={2000}
                value={form.notes}
                onChange={(event) =>
                  setForm({ ...form, notes: event.target.value })
                }
                placeholder="Add any additional payment notes..."
              />
            </div>
          </div>

          {modalError && (
            <div style={{ marginTop: '14px' }}>
              <AlertBanner type="error" message={modalError} />
            </div>
          )}

          <div className="ff-form-actions">
            <button
              type="button"
              className="ff-btn ff-btn-ghost"
              onClick={() => setShowForm(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="ff-btn ff-btn-primary"
              disabled={saving || !form.membershipId}
            >
              {saving ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(authorizeTargetId)}
        title="Authorize Partial Payment"
        message="Are you sure you want to authorize this partially paid membership and activate it?"
        confirmLabel="Authorize"
        tone="primary"
        loading={Boolean(authorizing)}
        onConfirm={confirmAuthorize}
        onCancel={() => setAuthorizeTargetId(null)}
      />

      <ConfirmDialog
        open={Boolean(refundTarget)}
        title="Refund Payment"
        message={`Refund ${formatCurrency(refundTarget?.amount)} from ${refundTarget?.clientName}? This will update their membership balance immediately.`}
        confirmLabel="Refund Payment"
        tone="danger"
        loading={Boolean(refunding)}
        onConfirm={confirmRefund}
        onCancel={() => setRefundTarget(null)}
      />
    </div>
  )
}

export default PaymentsPage
