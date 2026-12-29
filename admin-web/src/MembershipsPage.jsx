import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getClients,
  getMembershipPlans,
  createMembershipPlan,
  updateMembershipPlan,
  assignMembership,
  cancelMembership,
  getMembershipsByStatus,
} from './services/api'
import {
  AttendanceIcon,
  CheckCircleIcon,
  EditIcon,
  EyeIcon,
  MembershipsIcon,
  PaymentsIcon,
  PlusIcon,
  RefreshIcon,
} from './components/Icons'
import {
  AlertBanner,
  Card,
  ConfirmDialog,
  Drawer,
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

const emptyPlan = {
  name: '',
  category: 'GYM',
  description: '',
  durationDays: 30,
  price: '',
  active: true,
}

const PAGE_SIZE = 10

function getToday() {
  return new Date().toLocaleDateString('en-CA', {
    timeZone: 'Asia/Kolkata',
  })
}

function addDays(dateStr, days) {
  const date = new Date(`${dateStr}T00:00:00`)
  date.setDate(date.getDate() + days)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount || 0)
}

function formatDate(date) {
  if (!date) return '—'
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN')
}

function MembershipsPage({ credentials, currentUser, onToast }) {
  const isOwner = !currentUser || currentUser.role === 'OWNER'

  const [clients, setClients] = useState([])
  const [plans, setPlans] = useState([])
  const [memberships, setMemberships] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [modalError, setModalError] = useState('')
  const [success, setSuccess] = useState('')
  const [activeTab, setActiveTab] = useState('MEMBERSHIPS')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [showAssignForm, setShowAssignForm] = useState(false)
  const [assignTitle, setAssignTitle] = useState('Assign Membership')
  const [showPlanForm, setShowPlanForm] = useState(false)
  const [editingPlanId, setEditingPlanId] = useState(null)
  const [selectedMembership, setSelectedMembership] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  const [assignmentForm, setAssignmentForm] = useState({
    clientId: '',
    planId: '',
    startDate: getToday(),
  })

  const [planForm, setPlanForm] = useState(emptyPlan)

  const fetchMembershipData = useCallback(async () => {
    const [
      clientData,
      planData,
      pendingData,
      activeData,
      expiredData,
      cancelledData,
    ] = await Promise.all([
      getClients(credentials),
      getMembershipPlans(credentials),
      getMembershipsByStatus(credentials, 'PENDING'),
      getMembershipsByStatus(credentials, 'ACTIVE'),
      getMembershipsByStatus(credentials, 'EXPIRED'),
      getMembershipsByStatus(credentials, 'CANCELLED'),
    ])

    return {
      clients: (clientData || []).filter((client) => client.status === 'ACTIVE'),
      plans: planData || [],
      memberships: [
        ...(pendingData || []),
        ...(activeData || []),
        ...(expiredData || []),
        ...(cancelledData || []),
      ],
    }
  }, [credentials])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await fetchMembershipData()
      setClients(data.clients)
      setPlans(data.plans)
      setMemberships(data.memberships)
    } catch (err) {
      setError(err.message || 'Unable to load membership data.')
    } finally {
      setLoading(false)
    }
  }, [fetchMembershipData])

  useEffect(() => {
    let active = true
    fetchMembershipData()
      .then((data) => {
        if (!active) return
        setClients(data.clients)
        setPlans(data.plans)
        setMemberships(data.memberships)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load membership data.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchMembershipData])

  function openAssignForm() {
    setAssignTitle('Assign Membership')
    setAssignmentForm({
      clientId: '',
      planId: '',
      startDate: getToday(),
    })
    setModalError('')
    setShowAssignForm(true)
  }

  function openRenewForm(membership) {
    const today = getToday()
    const nextStart =
      membership.endDate && membership.endDate >= today
        ? addDays(membership.endDate, 1)
        : today

    setAssignTitle(`Renew Membership — ${membership.clientName}`)
    setAssignmentForm({
      clientId: membership.clientId || '',
      planId: membership.planId || '',
      startDate: nextStart,
    })
    setModalError('')
    setSelectedMembership(null)
    setShowAssignForm(true)
  }

  function openAddPlanForm() {
    setPlanForm(emptyPlan)
    setEditingPlanId(null)
    setModalError('')
    setShowPlanForm(true)
  }

  function openEditPlanForm(plan) {
    setPlanForm({
      name: plan.name || '',
      category: plan.category || 'GYM',
      description: plan.description || '',
      durationDays: plan.durationDays || 30,
      price: plan.price ?? '',
      active: plan.active,
    })
    setEditingPlanId(plan.id)
    setModalError('')
    setShowPlanForm(true)
  }

  async function handleAssignMembership(event) {
    event.preventDefault()
    setSaving(true)
    setModalError('')
    setSuccess('')

    try {
      await assignMembership(credentials, {
        clientId: assignmentForm.clientId,
        planId: assignmentForm.planId,
        startDate: assignmentForm.startDate,
      })

      const msg = 'Membership assigned successfully.'
      setSuccess(msg)
      onToast?.(msg, 'success')
      setShowAssignForm(false)
      await loadData()
    } catch (err) {
      setModalError(err.message || 'Unable to assign membership.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSavePlan(event) {
    event.preventDefault()
    setSaving(true)
    setModalError('')
    setSuccess('')

    const planData = {
      name: planForm.name.trim(),
      category: planForm.category,
      description: planForm.description.trim() || null,
      durationDays: Number(planForm.durationDays),
      price: Number(planForm.price),
      active: planForm.active,
    }

    try {
      if (editingPlanId) {
        await updateMembershipPlan(credentials, editingPlanId, planData)
        const msg = 'Membership plan updated successfully.'
        setSuccess(msg)
        onToast?.(msg, 'success')
      } else {
        await createMembershipPlan(credentials, planData)
        const msg = 'Membership plan created successfully.'
        setSuccess(msg)
        onToast?.(msg, 'success')
      }

      setShowPlanForm(false)
      setPlanForm(emptyPlan)
      setEditingPlanId(null)
      await loadData()
    } catch (err) {
      setModalError(err.message || 'Unable to save membership plan.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmCancelMembership() {
    if (!cancelTarget) return
    setCancelling(true)
    setError('')
    setSuccess('')

    try {
      await cancelMembership(credentials, cancelTarget.id)
      const msg = `Membership for ${cancelTarget.clientName} cancelled.`
      setSuccess(msg)
      onToast?.(msg, 'success')
      setCancelTarget(null)
      setSelectedMembership(null)
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to cancel membership.')
      setCancelTarget(null)
    } finally {
      setCancelling(false)
    }
  }

  const filteredMemberships = useMemo(() => {
    const searchText = search.trim().toLowerCase()
    return memberships.filter((membership) => {
      const matchesSearch =
        (membership.clientName || '').toLowerCase().includes(searchText) ||
        (membership.planName || '').toLowerCase().includes(searchText)
      const matchesStatus =
        statusFilter === 'ALL' || membership.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [memberships, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filteredMemberships.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

  const paginatedMemberships = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredMemberships.slice(start, start + PAGE_SIZE)
  }, [filteredMemberships, safePage])

  const statusCounts = {
    ALL: memberships.length,
    PENDING: memberships.filter((item) => item.status === 'PENDING').length,
    ACTIVE: memberships.filter((item) => item.status === 'ACTIVE').length,
    EXPIRED: memberships.filter((item) => item.status === 'EXPIRED').length,
    CANCELLED: memberships.filter((item) => item.status === 'CANCELLED').length,
  }

  const totalCollected = memberships.reduce(
    (total, item) => total + Number(item.paidAmount || 0),
    0
  )

  const totalDue = memberships
    .filter(
      (item) => item.status === 'PENDING' || item.status === 'ACTIVE'
    )
    .reduce((total, item) => total + Number(item.remainingAmount || 0), 0)

  const activePlans = plans.filter((plan) => plan.active).length

  return (
    <div className="ff-page-stack">
      <PageHeader
        eyebrow="Subscriptions & Plans"
        title="Membership Management"
        subtitle="Manage client subscriptions, membership plans, payments, and renewals."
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
              onClick={openAssignForm}
            >
              <PlusIcon size={16} />
              Assign Membership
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
          label="Amount Collected"
          value={formatCurrency(totalCollected)}
          description="Total recorded membership fees"
          icon={<PaymentsIcon size={19} />}
          badge={{ text: `${memberships.length} subscriptions` }}
        />
        <StatCard
          label="Active Memberships"
          value={statusCounts.ACTIVE}
          description="Currently active plans"
          icon={<CheckCircleIcon size={19} />}
          tone="green"
          badge={{ text: 'Active', tone: 'success' }}
        />
        <StatCard
          label="Total Memberships"
          value={memberships.length}
          description={`${statusCounts.EXPIRED} expired · ${statusCounts.CANCELLED} cancelled`}
          icon={<MembershipsIcon size={19} />}
          tone="purple"
        />
        <StatCard
          label="Outstanding Balance"
          value={formatCurrency(totalDue)}
          description="Remaining on active & pending plans"
          icon={<AttendanceIcon size={19} />}
          tone="amber"
          badge={{ text: `${statusCounts.PENDING} pending`, tone: 'warning' }}
        />
      </section>

      <div className="ff-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'MEMBERSHIPS'}
          className={`ff-tab ${activeTab === 'MEMBERSHIPS' ? 'is-active' : ''}`}
          onClick={() => {
            setActiveTab('MEMBERSHIPS')
            setPage(1)
          }}
        >
          Client Memberships
          <span className="ff-tab-count">{memberships.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'PLANS'}
          className={`ff-tab ${activeTab === 'PLANS' ? 'is-active' : ''}`}
          onClick={() => {
            setActiveTab('PLANS')
            setPage(1)
          }}
        >
          Membership Plans
          <span className="ff-tab-count">{plans.length}</span>
        </button>
      </div>

      {activeTab === 'MEMBERSHIPS' ? (
        <Card
          title="Client Subscriptions"
          subtitle="Track membership periods, payments, renewals, and status."
        >
          <div className="ff-toolbar">
            <div className="ff-toolbar-left">
              <SearchInput
                value={search}
                onChange={(value) => {
                  setSearch(value)
                  setPage(1)
                }}
                placeholder="Search client or plan..."
              />
              <FilterPills
                value={statusFilter}
                onChange={(value) => {
                  setStatusFilter(value)
                  setPage(1)
                }}
                options={['ALL', 'PENDING', 'ACTIVE', 'EXPIRED', 'CANCELLED'].map(
                  (status) => ({
                    value: status,
                    label:
                      status === 'ALL'
                        ? 'All'
                        : status.charAt(0) + status.slice(1).toLowerCase(),
                    count: statusCounts[status],
                  })
                )}
              />
            </div>
          </div>

          {loading ? (
            <LoadingState message="Loading memberships..." rows={5} />
          ) : filteredMemberships.length === 0 ? (
            <EmptyState
              icon={<MembershipsIcon size={22} />}
              title="No memberships found"
              description="Try changing your search or status filter."
            />
          ) : (
            <>
              <div className="ff-table-wrap">
                <table className="ff-table">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Membership Plan</th>
                      <th>Period</th>
                      <th>Total Fee</th>
                      <th>Paid</th>
                      <th>Balance</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {paginatedMemberships.map((membership) => (
                      <tr key={membership.id}>
                        <td>
                          <strong style={{ color: 'var(--ff-text-primary)' }}>
                            {membership.clientName || '—'}
                          </strong>
                        </td>
                        <td>{membership.planName || '—'}</td>
                        <td>
                          {formatDate(membership.startDate)} →{' '}
                          {formatDate(membership.endDate)}
                        </td>
                        <td className="ff-money">
                          {formatCurrency(membership.totalAmount)}
                        </td>
                        <td className="ff-money" style={{ color: 'var(--ff-success)' }}>
                          {formatCurrency(membership.paidAmount)}
                        </td>
                        <td
                          className="ff-money"
                          style={{
                            color:
                              Number(membership.remainingAmount) > 0
                                ? 'var(--ff-danger)'
                                : 'var(--ff-success)',
                          }}
                        >
                          {formatCurrency(membership.remainingAmount)}
                        </td>
                        <td>
                          <StatusBadge status={membership.status} />
                        </td>
                        <td>
                          <div className="ff-row-actions">
                            <button
                              type="button"
                              className="ff-btn ff-btn-ghost ff-btn-sm"
                              onClick={() => setSelectedMembership(membership)}
                            >
                              <EyeIcon size={14} />
                              View
                            </button>

                            {(membership.status === 'ACTIVE' ||
                              membership.status === 'EXPIRED') && (
                              <button
                                type="button"
                                className="ff-btn ff-btn-soft ff-btn-sm"
                                onClick={() => openRenewForm(membership)}
                              >
                                Renew
                              </button>
                            )}

                            {(membership.status === 'PENDING' ||
                              membership.status === 'ACTIVE') && (
                              <button
                                type="button"
                                className="ff-btn ff-btn-danger-outline ff-btn-sm"
                                onClick={() => setCancelTarget(membership)}
                              >
                                Cancel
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
                totalItems={filteredMemberships.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </>
          )}
        </Card>
      ) : (
        <Card
          title="Available Membership Plans"
          subtitle={`${activePlans} active plans available for assignment.`}
          action={
            isOwner && (
              <button
                type="button"
                className="ff-btn ff-btn-primary ff-btn-sm"
                onClick={openAddPlanForm}
              >
                <PlusIcon size={15} />
                Add Plan
              </button>
            )
          }
        >
          {loading ? (
            <LoadingState message="Loading plans..." rows={4} />
          ) : plans.length === 0 ? (
            <EmptyState
              icon={<MembershipsIcon size={22} />}
              title="No membership plans yet"
              description="Create your first plan to start assigning memberships."
              action={
                isOwner && (
                  <button
                    type="button"
                    className="ff-btn ff-btn-primary"
                    onClick={openAddPlanForm}
                  >
                    <PlusIcon size={15} />
                    Create Plan
                  </button>
                )
              }
            />
          ) : (
            <div className="ff-table-wrap">
              <table className="ff-table">
                <thead>
                  <tr>
                    <th>Plan Name</th>
                    <th>Category</th>
                    <th>Duration</th>
                    <th>Price</th>
                    <th>Status</th>
                    {isOwner && <th>Action</th>}
                  </tr>
                </thead>

                <tbody>
                  {plans.map((plan) => (
                    <tr key={plan.id}>
                      <td>
                        <strong style={{ color: 'var(--ff-text-primary)' }}>
                          {plan.name}
                        </strong>
                        {plan.description && (
                          <span className="ff-cell-sub">{plan.description}</span>
                        )}
                      </td>
                      <td>
                        <StatusBadge
                          status="NEW"
                          label={plan.category.replaceAll('_', ' ')}
                        />
                      </td>
                      <td>{plan.durationDays} days</td>
                      <td className="ff-money">{formatCurrency(plan.price)}</td>
                      <td>
                        <StatusBadge
                          status={plan.active ? 'ACTIVE' : 'INACTIVE'}
                          label={plan.active ? 'Active' : 'Inactive'}
                        />
                      </td>
                      {isOwner && (
                        <td>
                          <button
                            type="button"
                            className="ff-btn ff-btn-secondary ff-btn-sm"
                            onClick={() => openEditPlanForm(plan)}
                          >
                            <EditIcon size={14} />
                            Edit
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Assign / Renew Membership Modal */}
      <Modal
        open={showAssignForm}
        onClose={() => setShowAssignForm(false)}
        eyebrow="New Subscription"
        title={assignTitle}
        subtitle="Select an active client, membership plan, and start date."
        size="md"
        busy={saving}
      >
        <form onSubmit={handleAssignMembership}>
          <div className="ff-form-grid" style={{ gridTemplateColumns: '1fr' }}>
            <div className="ff-field">
              <label htmlFor="assign-client">Client *</label>
              <select
                id="assign-client"
                className="ff-select"
                value={assignmentForm.clientId}
                onChange={(event) =>
                  setAssignmentForm({
                    ...assignmentForm,
                    clientId: event.target.value,
                  })
                }
                required
              >
                <option value="">Select client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.fullName} — {client.email}
                  </option>
                ))}
              </select>
            </div>

            <div className="ff-field">
              <label htmlFor="assign-plan">Membership Plan *</label>
              <select
                id="assign-plan"
                className="ff-select"
                value={assignmentForm.planId}
                onChange={(event) =>
                  setAssignmentForm({
                    ...assignmentForm,
                    planId: event.target.value,
                  })
                }
                required
              >
                <option value="">Select plan</option>
                {plans
                  .filter((plan) => plan.active)
                  .map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} — {formatCurrency(plan.price)}
                    </option>
                  ))}
              </select>
            </div>

            <div className="ff-field">
              <label htmlFor="assign-start">Start Date *</label>
              <input
                id="assign-start"
                className="ff-input"
                type="date"
                value={assignmentForm.startDate}
                min={getToday()}
                onChange={(event) =>
                  setAssignmentForm({
                    ...assignmentForm,
                    startDate: event.target.value,
                  })
                }
                required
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
              onClick={() => setShowAssignForm(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="ff-btn ff-btn-primary"
              disabled={
                saving ||
                clients.length === 0 ||
                plans.filter((plan) => plan.active).length === 0
              }
            >
              {saving ? 'Assigning...' : 'Assign Membership'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Plan Modal */}
      <Modal
        open={showPlanForm}
        onClose={() => setShowPlanForm(false)}
        eyebrow="Plan Configuration"
        title={editingPlanId ? 'Edit Membership Plan' : 'Create Membership Plan'}
        subtitle="Set the details, duration, and price for this membership plan."
        size="md"
        busy={saving}
      >
        <form onSubmit={handleSavePlan}>
          <div className="ff-form-grid">
            <div className="ff-field">
              <label htmlFor="plan-name">Plan Name *</label>
              <input
                id="plan-name"
                className="ff-input"
                value={planForm.name}
                onChange={(event) =>
                  setPlanForm({ ...planForm, name: event.target.value })
                }
                maxLength={150}
                required
              />
            </div>

            <div className="ff-field">
              <label htmlFor="plan-category">Category *</label>
              <select
                id="plan-category"
                className="ff-select"
                value={planForm.category}
                onChange={(event) =>
                  setPlanForm({ ...planForm, category: event.target.value })
                }
                required
              >
                <option value="GYM">Gym</option>
                <option value="YOGA">Yoga</option>
                <option value="COMBINED">Combined Gym + Yoga</option>
                <option value="PERSONAL_TRAINING">Personal Training</option>
                <option value="GROUP_FITNESS">Group Fitness</option>
              </select>
            </div>

            <div className="ff-field">
              <label htmlFor="plan-duration">Duration (days) *</label>
              <input
                id="plan-duration"
                className="ff-input"
                type="number"
                min="1"
                max="3650"
                value={planForm.durationDays}
                onChange={(event) =>
                  setPlanForm({ ...planForm, durationDays: event.target.value })
                }
                required
              />
            </div>

            <div className="ff-field">
              <label htmlFor="plan-price">Price (₹) *</label>
              <input
                id="plan-price"
                className="ff-input"
                type="number"
                min="0"
                step="0.01"
                value={planForm.price}
                onChange={(event) =>
                  setPlanForm({ ...planForm, price: event.target.value })
                }
                required
              />
            </div>

            <div className="ff-field span-full">
              <label htmlFor="plan-description">Description</label>
              <textarea
                id="plan-description"
                className="ff-textarea"
                value={planForm.description}
                onChange={(event) =>
                  setPlanForm({ ...planForm, description: event.target.value })
                }
                maxLength={1000}
                rows={3}
              />
            </div>

            <div className="ff-field span-full">
              <label className="ff-checkbox-row">
                <input
                  type="checkbox"
                  checked={planForm.active}
                  onChange={(event) =>
                    setPlanForm({ ...planForm, active: event.target.checked })
                  }
                />
                Plan is active and available for assignment
              </label>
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
              onClick={() => setShowPlanForm(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="ff-btn ff-btn-primary"
              disabled={saving}
            >
              {saving
                ? 'Saving...'
                : editingPlanId
                  ? 'Update Plan'
                  : 'Create Plan'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Membership Detail Drawer */}
      <Drawer
        open={Boolean(selectedMembership)}
        onClose={() => setSelectedMembership(null)}
        eyebrow="SUBSCRIPTION DETAILS"
        title={selectedMembership?.clientName || 'Membership'}
        subtitle={selectedMembership?.planName || ''}
        footer={
          selectedMembership && (
            <>
              {(selectedMembership.status === 'ACTIVE' ||
                selectedMembership.status === 'EXPIRED') && (
                <button
                  type="button"
                  className="ff-btn ff-btn-primary"
                  onClick={() => openRenewForm(selectedMembership)}
                >
                  Renew Membership
                </button>
              )}
              {(selectedMembership.status === 'PENDING' ||
                selectedMembership.status === 'ACTIVE') && (
                <button
                  type="button"
                  className="ff-btn ff-btn-danger-outline"
                  onClick={() => setCancelTarget(selectedMembership)}
                >
                  Cancel Membership
                </button>
              )}
            </>
          )
        }
      >
        {selectedMembership && (
          <>
            <div className="ff-list-row" style={{ paddingTop: 0 }}>
              <div className="ff-avatar-badge">
                {(selectedMembership.clientName || 'M').charAt(0).toUpperCase()}
              </div>
              <div className="ff-list-main">
                <strong>{selectedMembership.clientName}</strong>
                <span>{selectedMembership.planName}</span>
              </div>
              <StatusBadge status={selectedMembership.status} />
            </div>

            <div className="ff-detail-grid">
              <div className="ff-detail-item">
                <span>Start Date</span>
                <strong>{formatDate(selectedMembership.startDate)}</strong>
              </div>
              <div className="ff-detail-item">
                <span>End Date</span>
                <strong>{formatDate(selectedMembership.endDate)}</strong>
              </div>
              <div className="ff-detail-item">
                <span>Total Fee</span>
                <strong>{formatCurrency(selectedMembership.totalAmount)}</strong>
              </div>
              <div className="ff-detail-item">
                <span>Amount Paid</span>
                <strong style={{ color: 'var(--ff-success)' }}>
                  {formatCurrency(selectedMembership.paidAmount)}
                </strong>
              </div>
              <div className="ff-detail-item">
                <span>Remaining Balance</span>
                <strong
                  style={{
                    color:
                      Number(selectedMembership.remainingAmount) > 0
                        ? 'var(--ff-danger)'
                        : 'var(--ff-success)',
                  }}
                >
                  {formatCurrency(selectedMembership.remainingAmount)}
                </strong>
              </div>
              <div className="ff-detail-item">
                <span>Category</span>
                <strong>
                  {String(selectedMembership.category || '—').replaceAll('_', ' ')}
                </strong>
              </div>
              <div className="ff-detail-item">
                <span>Activated By</span>
                <strong>{selectedMembership.activatedByName || '—'}</strong>
              </div>
              <div className="ff-detail-item">
                <span>Partial Payment Auth</span>
                <strong>
                  {selectedMembership.partialPaymentAuthorizedByName || '—'}
                </strong>
              </div>
            </div>
          </>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Membership"
        message={`Are you sure you want to cancel ${cancelTarget?.clientName}'s "${cancelTarget?.planName}" membership?`}
        confirmLabel="Cancel Membership"
        tone="danger"
        loading={cancelling}
        onConfirm={confirmCancelMembership}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  )
}

export default MembershipsPage
