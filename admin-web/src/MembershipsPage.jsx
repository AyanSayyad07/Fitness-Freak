
import { useEffect, useState } from 'react'
import {
  getClients,
  getMembershipPlans,
  createMembershipPlan,
  updateMembershipPlan,
  assignMembership,
  getMembershipsByStatus,
} from './services/api'

const emptyPlan = {
  name: '',
  category: 'GYM',
  description: '',
  durationDays: 30,
  price: '',
  active: true,
}

function getToday() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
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

function MembershipsPage({ credentials }) {
  const [clients, setClients] = useState([])
  const [plans, setPlans] = useState([])
  const [memberships, setMemberships] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [activeTab, setActiveTab] = useState('MEMBERSHIPS')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [showAssignForm, setShowAssignForm] = useState(false)
  const [showPlanForm, setShowPlanForm] = useState(false)
  const [editingPlanId, setEditingPlanId] = useState(null)

  const [assignmentForm, setAssignmentForm] = useState({
    clientId: '',
    planId: '',
    startDate: getToday(),
  })

  const [planForm, setPlanForm] = useState(emptyPlan)

  async function loadData() {
    setLoading(true)
    setError('')

    try {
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

      setClients(clientData.filter((client) => client.status === 'ACTIVE'))
      setPlans(planData)
      setMemberships([
        ...pendingData,
        ...activeData,
        ...expiredData,
        ...cancelledData,
      ])
    } catch (err) {
      setError(err.message || 'Unable to load membership data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  function openAssignForm() {
    setAssignmentForm({
      clientId: '',
      planId: '',
      startDate: getToday(),
    })
    setError('')
    setSuccess('')
    setShowAssignForm(true)
  }

  function openAddPlanForm() {
    setPlanForm(emptyPlan)
    setEditingPlanId(null)
    setError('')
    setSuccess('')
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
    setError('')
    setSuccess('')
    setShowPlanForm(true)
  }

  async function handleAssignMembership(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await assignMembership(credentials, {
        clientId: assignmentForm.clientId,
        planId: assignmentForm.planId,
        startDate: assignmentForm.startDate,
      })

      setSuccess('Membership assigned successfully.')
      setShowAssignForm(false)
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to assign membership.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSavePlan(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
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
        setSuccess('Membership plan updated successfully.')
      } else {
        await createMembershipPlan(credentials, planData)
        setSuccess('Membership plan created successfully.')
      }

      setShowPlanForm(false)
      setPlanForm(emptyPlan)
      setEditingPlanId(null)
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to save membership plan.')
    } finally {
      setSaving(false)
    }
  }

  const filteredMemberships = memberships.filter((membership) => {
    const searchText = search.toLowerCase()

    const matchesSearch =
      (membership.clientName || '').toLowerCase().includes(searchText) ||
      (membership.planName || '').toLowerCase().includes(searchText)

    const matchesStatus =
      statusFilter === 'ALL' || membership.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const statusCounts = {
    ALL: memberships.length,
    PENDING: memberships.filter((item) => item.status === 'PENDING').length,
    ACTIVE: memberships.filter((item) => item.status === 'ACTIVE').length,
    EXPIRED: memberships.filter((item) => item.status === 'EXPIRED').length,
    CANCELLED: memberships.filter((item) => item.status === 'CANCELLED').length,
  }

  const totalCollected = memberships.reduce(
    (total, item) => total + Number(item.paidAmount || 0),
    0,
  )

  const totalDue = memberships.reduce(
    (total, item) => total + Number(item.remainingAmount || 0),
    0,
  )

  const activePlans = plans.filter((plan) => plan.active).length

  return (
    <section className="memberships-page">
      <div className="membership-page-header">
        <div>
          <span className="membership-eyebrow">SUBSCRIPTIONS & PLANS</span>
          <h2>Membership Management</h2>
          <p>Manage client subscriptions, plans, payments and renewals.</p>
        </div>

        <button className="membership-primary-button" onClick={openAssignForm}>
          <span>＋</span> Assign Membership
        </button>
      </div>

      {error && <div className="clients-error">{error}</div>}
      {success && <div className="clients-success">{success}</div>}

      <div className="membership-stats-grid">
        <div className="membership-stat-card">
          <div className="membership-stat-icon purple">♙</div>
          <div>
            <span>Total Memberships</span>
            <strong>{memberships.length}</strong>
            <small>All subscription records</small>
          </div>
        </div>

        <div className="membership-stat-card">
          <div className="membership-stat-icon green">✓</div>
          <div>
            <span>Active Memberships</span>
            <strong>{statusCounts.ACTIVE}</strong>
            <small>Currently active plans</small>
          </div>
        </div>

        <div className="membership-stat-card">
          <div className="membership-stat-icon orange">₹</div>
          <div>
            <span>Amount Collected</span>
            <strong>{formatCurrency(totalCollected)}</strong>
            <small>Total recorded payments</small>
          </div>
        </div>

        <div className="membership-stat-card">
          <div className="membership-stat-icon red">◷</div>
          <div>
            <span>Outstanding Balance</span>
            <strong>{formatCurrency(totalDue)}</strong>
            <small>Remaining membership fees</small>
          </div>
        </div>
      </div>

      <div className="membership-tabs">
        <button
          className={activeTab === 'MEMBERSHIPS' ? 'active' : ''}
          onClick={() => setActiveTab('MEMBERSHIPS')}
        >
          Client Memberships
          <span>{memberships.length}</span>
        </button>

        <button
          className={activeTab === 'PLANS' ? 'active' : ''}
          onClick={() => setActiveTab('PLANS')}
        >
          Membership Plans
          <span>{plans.length}</span>
        </button>
      </div>

      {activeTab === 'MEMBERSHIPS' ? (
        <>
          <div className="membership-content-toolbar">
            <div>
              <h3>Client Subscriptions</h3>
              <p>Track membership periods, payments and status.</p>
            </div>

            <div className="membership-search">
              <span>⌕</span>
              <input
                type="search"
                placeholder="Search client or plan..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          <div className="membership-filter-row">
            {['ALL', 'PENDING', 'ACTIVE', 'EXPIRED', 'CANCELLED'].map((status) => (
              <button
                key={status}
                className={statusFilter === status ? 'active' : ''}
                onClick={() => setStatusFilter(status)}
              >
                {status === 'ALL'
                  ? 'All'
                  : status.charAt(0) + status.slice(1).toLowerCase()}
                <span>{statusCounts[status]}</span>
              </button>
            ))}
          </div>

          <div className="membership-data-panel">
            {loading ? (
              <div className="clients-message">Loading memberships...</div>
            ) : filteredMemberships.length === 0 ? (
              <div className="membership-empty-state">
                <span>♙</span>
                <strong>No memberships found</strong>
                <p>Try changing your search or status filter.</p>
              </div>
            ) : (
              <div className="clients-table-wrapper">
                <table className="clients-table membership-table membership-modern-table">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Membership Plan</th>
                      <th>Start Date</th>
                      <th>End Date</th>
                      <th>Total Fee</th>
                      <th>Paid</th>
                      <th>Balance</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredMemberships.map((membership) => (
                      <tr key={membership.id}>
                        <td>
                          <strong className="membership-client-name">
                            {membership.clientName || '—'}
                          </strong>
                        </td>
                        <td>{membership.planName || '—'}</td>
                        <td>{formatDate(membership.startDate)}</td>
                        <td>{formatDate(membership.endDate)}</td>
                        <td className="membership-money">
                          {formatCurrency(membership.totalAmount)}
                        </td>
                        <td className="membership-paid">
                          {formatCurrency(membership.paidAmount)}
                        </td>
                        <td className={
                          Number(membership.remainingAmount) > 0
                            ? 'membership-balance-due'
                            : 'membership-balance-paid'
                        }>
                          {formatCurrency(membership.remainingAmount)}
                        </td>
                        <td>
                          <span className={`membership-status-pill ${String(membership.status || '').toLowerCase()}`}>
                            {membership.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="membership-content-toolbar">
            <div>
              <h3>Available Membership Plans</h3>
              <p>{activePlans} active plans available for assignment.</p>
            </div>

            <button className="membership-primary-button" onClick={openAddPlanForm}>
              <span>＋</span> Add Plan
            </button>
          </div>

          <div className="membership-data-panel">
            {loading ? (
              <div className="clients-message">Loading plans...</div>
            ) : plans.length === 0 ? (
              <div className="membership-empty-state">
                <span>▤</span>
                <strong>No membership plans yet</strong>
                <p>Create your first plan to start assigning memberships.</p>
              </div>
            ) : (
              <div className="clients-table-wrapper">
                <table className="clients-table membership-modern-table">
                  <thead>
                    <tr>
                      <th>Plan Name</th>
                      <th>Category</th>
                      <th>Duration</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {plans.map((plan) => (
                      <tr key={plan.id}>
                        <td>
                          <strong className="membership-client-name">{plan.name}</strong>
                          {plan.description && (
                            <small className="membership-plan-description">
                              {plan.description}
                            </small>
                          )}
                        </td>
                        <td>
                          <span className="membership-category-label">
                            {plan.category.replaceAll('_', ' ')}
                          </span>
                        </td>
                        <td>{plan.durationDays} days</td>
                        <td className="membership-money">
                          {formatCurrency(plan.price)}
                        </td>
                        <td>
                          <span className={`membership-status-pill ${plan.active ? 'active' : 'inactive'}`}>
                            {plan.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <button
                            className="membership-edit-button"
                            onClick={() => openEditPlanForm(plan)}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {showAssignForm && (
        <div className="client-modal-overlay">
          <form className="client-form membership-modern-form" onSubmit={handleAssignMembership}>
            <div className="client-form-header">
              <div>
                <span className="membership-eyebrow">NEW SUBSCRIPTION</span>
                <h2>Assign Membership</h2>
                <p>Select a client, plan and membership start date.</p>
              </div>
              <button
                type="button"
                className="close-client-form"
                onClick={() => setShowAssignForm(false)}
              >
                ×
              </button>
            </div>

            <div className="membership-form-grid">
              <label>
                Client *
                <select
                  value={assignmentForm.clientId}
                  onChange={(event) => setAssignmentForm({
                    ...assignmentForm,
                    clientId: event.target.value,
                  })}
                  required
                >
                  <option value="">Select client</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.fullName} — {client.email}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Membership Plan *
                <select
                  value={assignmentForm.planId}
                  onChange={(event) => setAssignmentForm({
                    ...assignmentForm,
                    planId: event.target.value,
                  })}
                  required
                >
                  <option value="">Select plan</option>
                  {plans.filter((plan) => plan.active).map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} — {formatCurrency(plan.price)}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Start Date *
                <input
                  type="date"
                  value={assignmentForm.startDate}
                  min={getToday()}
                  onChange={(event) => setAssignmentForm({
                    ...assignmentForm,
                    startDate: event.target.value,
                  })}
                  required
                />
              </label>
            </div>

            {error && <div className="clients-error">{error}</div>}

            <div className="client-form-actions">
              <button
                type="button"
                className="cancel-client-button"
                onClick={() => setShowAssignForm(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="membership-primary-button"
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
        </div>
      )}

      {showPlanForm && (
        <div className="client-modal-overlay">
          <form className="client-form membership-modern-form" onSubmit={handleSavePlan}>
            <div className="client-form-header">
              <div>
                <span className="membership-eyebrow">PLAN CONFIGURATION</span>
                <h2>{editingPlanId ? 'Edit Membership Plan' : 'Create Membership Plan'}</h2>
                <p>Set the details, duration and price for this plan.</p>
              </div>
              <button
                type="button"
                className="close-client-form"
                onClick={() => setShowPlanForm(false)}
              >
                ×
              </button>
            </div>

            <div className="membership-form-grid">
              <label>
                Plan Name *
                <input
                  value={planForm.name}
                  onChange={(event) => setPlanForm({
                    ...planForm,
                    name: event.target.value,
                  })}
                  maxLength="150"
                  required
                />
              </label>

              <label>
                Category *
                <select
                  value={planForm.category}
                  onChange={(event) => setPlanForm({
                    ...planForm,
                    category: event.target.value,
                  })}
                  required
                >
                  <option value="GYM">Gym</option>
                  <option value="YOGA">Yoga</option>
                  <option value="COMBINED">Combined Gym + Yoga</option>
                  <option value="PERSONAL_TRAINING">Personal Training</option>
                  <option value="GROUP_FITNESS">Group Fitness</option>
                </select>
              </label>

              <label>
                Duration (days) *
                <input
                  type="number"
                  min="1"
                  max="3650"
                  value={planForm.durationDays}
                  onChange={(event) => setPlanForm({
                    ...planForm,
                    durationDays: event.target.value,
                  })}
                  required
                />
              </label>

              <label>
                Price (₹) *
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={planForm.price}
                  onChange={(event) => setPlanForm({
                    ...planForm,
                    price: event.target.value,
                  })}
                  required
                />
              </label>

              <label className="membership-description-field">
                Description
                <textarea
                  value={planForm.description}
                  onChange={(event) => setPlanForm({
                    ...planForm,
                    description: event.target.value,
                  })}
                  maxLength="1000"
                  rows="3"
                />
              </label>

              <label className="membership-active-field">
                <input
                  type="checkbox"
                  checked={planForm.active}
                  onChange={(event) => setPlanForm({
                    ...planForm,
                    active: event.target.checked,
                  })}
                />
                Plan is active and available for assignment
              </label>
            </div>

            {error && <div className="clients-error">{error}</div>}

            <div className="client-form-actions">
              <button
                type="button"
                className="cancel-client-button"
                onClick={() => setShowPlanForm(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="membership-primary-button"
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
        </div>
      )}
    </section>
  )
}

export default MembershipsPage
