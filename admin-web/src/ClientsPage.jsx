import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getClients,
  createClient,
  updateClient,
  deleteClient,
  reactivateClient,
  resendClientInvitation,
  getClientMemberships,
  getPayments,
} from './services/api'
import {
  CheckCircleIcon,
  ClientsIcon,
  EditIcon,
  EyeIcon,
  MailIcon,
  PlusIcon,
  RefreshIcon,
  SortIcon,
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

const emptyForm = {
  fullName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  gender: '',
  address: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  notes: '',
}

const PAGE_SIZE = 10

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount || 0)
}

function ClientsPage({ credentials, currentUser, onToast }) {
  const isOwner = !currentUser || currentUser.role === 'OWNER'

  const [clients, setClients] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [sortAsc, setSortAsc] = useState(true)
  const [page, setPage] = useState(1)

  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [detailClient, setDetailClient] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailMemberships, setDetailMemberships] = useState([])
  const [detailPayments, setDetailPayments] = useState([])
  const [confirmState, setConfirmState] = useState(null)
  const [resendingId, setResendingId] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')

  const loadClients = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await getClients(credentials)
      setClients(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Unable to load clients.')
    } finally {
      setLoading(false)
    }
  }, [credentials])

  useEffect(() => {
    let active = true
    getClients(credentials)
      .then((data) => {
        if (!active) return
        setClients(Array.isArray(data) ? data : [])
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load clients.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [credentials])

  async function openClientDetail(client) {
    setDetailClient(client)
    setDetailLoading(true)
    setDetailMemberships([])
    setDetailPayments([])

    try {
      const [mems, pays] = await Promise.all([
        getClientMemberships(credentials, client.id),
        getPayments(credentials),
      ])
      setDetailMemberships(Array.isArray(mems) ? mems : [])
      setDetailPayments(
        Array.isArray(pays)
          ? pays.filter((p) => String(p.clientId) === String(client.id))
          : []
      )
    } catch {
      // Non-fatal: still display basic profile info
    } finally {
      setDetailLoading(false)
    }
  }

  function openAddForm() {
    setForm(emptyForm)
    setEditingId(null)
    setFormError('')
    setShowForm(true)
  }

  function openEditForm(client) {
    setForm({
      fullName: client.fullName || '',
      email: client.email || '',
      phone: client.phone || '',
      dateOfBirth: client.dateOfBirth || '',
      gender: client.gender || '',
      address: client.address || '',
      emergencyContactName: client.emergencyContactName || '',
      emergencyContactPhone: client.emergencyContactPhone || '',
      notes: client.notes || '',
    })
    setEditingId(client.id)
    setFormError('')
    setDetailClient(null)
    setShowForm(true)
  }

  function handleChange(event) {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    setError('')
    setSuccess('')

    const clientData = {
      ...form,
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      dateOfBirth: form.dateOfBirth || null,
      gender: form.gender || null,
      address: form.address.trim() || null,
      emergencyContactName: form.emergencyContactName.trim() || null,
      emergencyContactPhone: form.emergencyContactPhone.trim() || null,
      notes: form.notes.trim() || null,
    }

    try {
      if (editingId) {
        await updateClient(credentials, editingId, clientData)
        const msg = 'Client updated successfully.'
        setSuccess(msg)
        onToast?.(msg, 'success')
      } else {
        await createClient(credentials, clientData)
        const msg = 'Client created. An activation invitation will be emailed.'
        setSuccess(msg)
        onToast?.(msg, 'success')
      }

      setShowForm(false)
      setForm(emptyForm)
      setEditingId(null)
      await loadClients()
    } catch (err) {
      setFormError(err.message || 'Unable to save client.')
    } finally {
      setSaving(false)
    }
  }

  async function handleResendInvite(client) {
    setResendingId(client.id)
    setError('')
    setSuccess('')
    try {
      await resendClientInvitation(credentials, client.id)
      const msg = `Activation invitation resent to ${client.email}.`
      setSuccess(msg)
      onToast?.(msg, 'success')
    } catch (err) {
      setError(err.message || 'Unable to resend invitation.')
    } finally {
      setResendingId(null)
    }
  }

  async function executeStatusAction() {
    if (!confirmState) return
    const { type, client } = confirmState
    setConfirming(true)
    setError('')
    setSuccess('')

    try {
      if (type === 'deactivate') {
        await deleteClient(credentials, client.id)
        const msg = 'Client deactivated successfully.'
        setSuccess(msg)
        onToast?.(msg, 'success')
      } else {
        await reactivateClient(credentials, client.id)
        const msg = 'Client reactivated successfully.'
        setSuccess(msg)
        onToast?.(msg, 'success')
      }
      setConfirmState(null)
      setDetailClient(null)
      await loadClients()
    } catch (err) {
      setError(
        err.message ||
          `Unable to ${type === 'deactivate' ? 'deactivate' : 'reactivate'} client.`
      )
      setConfirmState(null)
    } finally {
      setConfirming(false)
    }
  }

  const activeCount = clients.filter((c) => c.status === 'ACTIVE').length
  const inactiveCount = clients.filter((c) => c.status === 'INACTIVE').length

  const filteredClients = useMemo(() => {
    const searchText = search.trim().toLowerCase()
    const matches = clients.filter((client) => {
      const matchesSearch =
        (client.fullName || '').toLowerCase().includes(searchText) ||
        (client.email || '').toLowerCase().includes(searchText) ||
        (client.phone || '').toLowerCase().includes(searchText)

      const matchesStatus =
        statusFilter === 'ALL' || client.status === statusFilter

      return matchesSearch && matchesStatus
    })

    return [...matches].sort((a, b) => {
      const cmp = (a.fullName || '').localeCompare(b.fullName || '')
      return sortAsc ? cmp : -cmp
    })
  }, [clients, search, statusFilter, sortAsc])

  const totalPages = Math.max(1, Math.ceil(filteredClients.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

  const paginatedClients = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredClients.slice(start, start + PAGE_SIZE)
  }, [filteredClients, safePage])

  function initials(name) {
    return (name || 'C')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('')
  }

  return (
    <div className="ff-page-stack">
      <PageHeader
        eyebrow="Client Management"
        title="Members & Clients"
        subtitle="Manage your studio members, emergency contacts, and account statuses."
        actions={
          <>
            <button
              type="button"
              className="ff-btn ff-btn-secondary"
              onClick={loadClients}
              disabled={loading}
            >
              <RefreshIcon size={15} />
              Refresh
            </button>
            <button
              type="button"
              className="ff-btn ff-btn-primary"
              onClick={openAddForm}
            >
              <PlusIcon size={16} />
              Add New Client
            </button>
          </>
        }
      />

      {error && (
        <AlertBanner
          type="error"
          message={error}
          onDismiss={() => setError('')}
        />
      )}
      {success && (
        <AlertBanner
          type="success"
          message={success}
          onDismiss={() => setSuccess('')}
        />
      )}

      <section className="ff-stats-grid cols-3">
        <StatCard
          featured
          label="Total Clients"
          value={clients.length}
          description="All registered studio clients"
          icon={<ClientsIcon size={19} />}
          badge={{ text: 'Directory' }}
        />
        <StatCard
          label="Active Clients"
          value={activeCount}
          description="Currently active accounts"
          icon={<CheckCircleIcon size={19} />}
          tone="green"
          badge={{ text: 'Active', tone: 'success' }}
        />
        <StatCard
          label="Inactive Clients"
          value={inactiveCount}
          description="Deactivated accounts"
          icon={<ClientsIcon size={19} />}
          tone="amber"
          badge={{ text: 'Inactive', tone: 'warning' }}
        />
      </section>

      <Card
        title="Client Directory"
        subtitle={`Showing ${filteredClients.length} of ${clients.length} clients`}
      >
        <div className="ff-toolbar">
          <div className="ff-toolbar-left">
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value)
                setPage(1)
              }}
              placeholder="Search name, email or phone..."
            />
            <FilterPills
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value)
                setPage(1)
              }}
              options={[
                { value: 'ALL', label: 'All', count: clients.length },
                { value: 'ACTIVE', label: 'Active', count: activeCount },
                { value: 'INACTIVE', label: 'Inactive', count: inactiveCount },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading clients..." rows={5} />
        ) : filteredClients.length === 0 ? (
          <EmptyState
            icon={<ClientsIcon size={22} />}
            title="No clients found"
            description={
              search
                ? 'Try changing your search query or status filter.'
                : 'There are no clients in this category yet.'
            }
            action={
              !search && (
                <button
                  type="button"
                  className="ff-btn ff-btn-primary"
                  onClick={openAddForm}
                >
                  <PlusIcon size={15} />
                  Add First Client
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="ff-table-wrap">
              <table className="ff-table">
                <thead>
                  <tr>
                    <th>
                      <button
                        type="button"
                        className="ff-th-sort"
                        onClick={() => setSortAsc((prev) => !prev)}
                      >
                        Client
                        <SortIcon size={13} />
                      </button>
                    </th>
                    <th>Email Address</th>
                    <th>Phone</th>
                    <th>Account</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedClients.map((client) => (
                    <tr key={client.id}>
                      <td>
                        <div className="ff-cell-primary">
                          <div className="ff-avatar-badge">
                            {initials(client.fullName)}
                          </div>
                          <div>
                            <strong>{client.fullName || 'Unnamed Client'}</strong>
                            {client.gender && (
                              <span className="ff-cell-sub">{client.gender}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>{client.email || '—'}</td>
                      <td>{client.phone || '—'}</td>
                      <td>
                        {client.userStatus ? (
                          <StatusBadge
                            status={client.userStatus}
                            label={
                              client.userStatus === 'PENDING'
                                ? 'Invite Pending'
                                : 'Activated'
                            }
                          />
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <StatusBadge
                          status={client.status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE'}
                          label={client.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                        />
                      </td>
                      <td>
                        <div className="ff-row-actions">
                          <button
                            type="button"
                            className="ff-btn ff-btn-ghost ff-btn-sm"
                            onClick={() => openClientDetail(client)}
                            title="View profile & history"
                          >
                            <EyeIcon size={14} />
                            View
                          </button>

                          <button
                            type="button"
                            className="ff-btn ff-btn-secondary ff-btn-sm"
                            onClick={() => openEditForm(client)}
                          >
                            <EditIcon size={14} />
                            Edit
                          </button>

                          {client.status === 'ACTIVE' &&
                            client.userStatus === 'PENDING' && (
                              <button
                                type="button"
                                className="ff-btn ff-btn-soft ff-btn-sm"
                                onClick={() => handleResendInvite(client)}
                                disabled={resendingId === client.id}
                              >
                                <MailIcon size={13} />
                                {resendingId === client.id
                                  ? 'Sending...'
                                  : 'Resend Invite'}
                              </button>
                            )}

                          {client.status === 'ACTIVE' ? (
                            isOwner && (
                              <button
                                type="button"
                                className="ff-btn ff-btn-danger-outline ff-btn-sm"
                                onClick={() =>
                                  setConfirmState({ type: 'deactivate', client })
                                }
                              >
                                Deactivate
                              </button>
                            )
                          ) : (
                            <button
                              type="button"
                              className="ff-btn ff-btn-soft ff-btn-sm"
                              onClick={() =>
                                setConfirmState({ type: 'reactivate', client })
                              }
                            >
                              Reactivate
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
              totalItems={filteredClients.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      {/* Add / Edit Client Modal */}
      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        eyebrow={editingId ? 'Client Information' : 'New Registration'}
        title={editingId ? 'Edit Client' : 'Add New Client'}
        subtitle={
          editingId
            ? 'Update the client profile details below.'
            : 'An account activation invitation will be sent by email.'
        }
        size="lg"
        busy={saving}
      >
        <form onSubmit={handleSubmit}>
          <div className="ff-form-grid">
            <div className="ff-field">
              <label htmlFor="client-fullName">Full Name *</label>
              <input
                id="client-fullName"
                className="ff-input"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                maxLength={150}
                placeholder="Enter full name"
                required
              />
            </div>

            <div className="ff-field">
              <label htmlFor="client-email">Email Address *</label>
              <input
                id="client-email"
                className="ff-input"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                maxLength={255}
                placeholder="name@example.com"
                required
              />
            </div>

            <div className="ff-field">
              <label htmlFor="client-phone">Phone Number</label>
              <input
                id="client-phone"
                className="ff-input"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="10 to 15 digits"
                pattern="[+]?[0-9]{10,15}"
                title="Enter 10 to 15 digits, optionally starting with +"
              />
            </div>

            <div className="ff-field">
              <label htmlFor="client-dob">Date of Birth</label>
              <input
                id="client-dob"
                className="ff-input"
                type="date"
                name="dateOfBirth"
                value={form.dateOfBirth}
                onChange={handleChange}
              />
            </div>

            <div className="ff-field">
              <label htmlFor="client-gender">Gender</label>
              <select
                id="client-gender"
                className="ff-select"
                name="gender"
                value={form.gender}
                onChange={handleChange}
              >
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="ff-field">
              <label htmlFor="client-emgName">Emergency Contact Name</label>
              <input
                id="client-emgName"
                className="ff-input"
                name="emergencyContactName"
                value={form.emergencyContactName}
                onChange={handleChange}
                maxLength={150}
                placeholder="Contact person's name"
              />
            </div>

            <div className="ff-field">
              <label htmlFor="client-emgPhone">Emergency Contact Phone</label>
              <input
                id="client-emgPhone"
                className="ff-input"
                name="emergencyContactPhone"
                value={form.emergencyContactPhone}
                onChange={handleChange}
                placeholder="10 to 15 digits"
                pattern="[+]?[0-9]{10,15}"
                title="Enter 10 to 15 digits, optionally starting with +"
              />
            </div>

            <div className="ff-field span-full">
              <label htmlFor="client-address">Address</label>
              <textarea
                id="client-address"
                className="ff-textarea"
                name="address"
                value={form.address}
                onChange={handleChange}
                maxLength={500}
                rows={2}
                placeholder="Enter residential address"
              />
            </div>

            <div className="ff-field span-full">
              <label htmlFor="client-notes">Notes</label>
              <textarea
                id="client-notes"
                className="ff-textarea"
                name="notes"
                value={form.notes}
                onChange={handleChange}
                maxLength={2000}
                rows={3}
                placeholder="Additional information..."
              />
            </div>
          </div>

          {formError && (
            <div style={{ marginTop: '14px' }}>
              <AlertBanner type="error" message={formError} />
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
              disabled={saving}
            >
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Save Changes'
                  : 'Create Client'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Client Detail Drawer with Membership & Payment History */}
      <Drawer
        open={Boolean(detailClient)}
        onClose={() => setDetailClient(null)}
        eyebrow="CLIENT PROFILE"
        title={detailClient?.fullName || 'Client Details'}
        subtitle={detailClient?.email || ''}
        footer={
          detailClient && (
            <>
              {detailClient.status === 'ACTIVE' &&
                detailClient.userStatus === 'PENDING' && (
                  <button
                    type="button"
                    className="ff-btn ff-btn-soft"
                    onClick={() => handleResendInvite(detailClient)}
                    disabled={resendingId === detailClient.id}
                  >
                    <MailIcon size={15} />
                    {resendingId === detailClient.id
                      ? 'Sending...'
                      : 'Resend Invite'}
                  </button>
                )}
              <button
                type="button"
                className="ff-btn ff-btn-secondary"
                onClick={() => openEditForm(detailClient)}
              >
                <EditIcon size={15} />
                Edit Profile
              </button>
              {detailClient.status === 'ACTIVE' ? (
                isOwner && (
                  <button
                    type="button"
                    className="ff-btn ff-btn-danger-outline"
                    onClick={() =>
                      setConfirmState({ type: 'deactivate', client: detailClient })
                    }
                  >
                    Deactivate
                  </button>
                )
              ) : (
                <button
                  type="button"
                  className="ff-btn ff-btn-primary"
                  onClick={() =>
                    setConfirmState({ type: 'reactivate', client: detailClient })
                  }
                >
                  Reactivate
                </button>
              )}
            </>
          )
        }
      >
        {detailClient && (
          <>
            <div className="ff-list-row" style={{ paddingTop: 0 }}>
              <div
                className="ff-avatar-badge"
                style={{ width: '48px', height: '48px', fontSize: '17px' }}
              >
                {initials(detailClient.fullName)}
              </div>
              <div className="ff-list-main">
                <strong>{detailClient.fullName}</strong>
                <span>{detailClient.email}</span>
              </div>
              <StatusBadge
                status={detailClient.status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE'}
                label={detailClient.status === 'ACTIVE' ? 'Active' : 'Inactive'}
              />
            </div>

            <div className="ff-detail-grid">
              <div className="ff-detail-item">
                <span>Phone</span>
                <strong>{detailClient.phone || '—'}</strong>
              </div>
              <div className="ff-detail-item">
                <span>Account Login</span>
                <strong>
                  {detailClient.userStatus === 'PENDING'
                    ? 'Invitation Pending'
                    : detailClient.userStatus || '—'}
                </strong>
              </div>
              <div className="ff-detail-item">
                <span>Gender</span>
                <strong>{detailClient.gender || '—'}</strong>
              </div>
              <div className="ff-detail-item">
                <span>Date of Birth</span>
                <strong>{detailClient.dateOfBirth || '—'}</strong>
              </div>
              <div className="ff-detail-item">
                <span>Emergency Contact</span>
                <strong>{detailClient.emergencyContactName || '—'}</strong>
              </div>
              <div className="ff-detail-item">
                <span>Emergency Phone</span>
                <strong>{detailClient.emergencyContactPhone || '—'}</strong>
              </div>
              <div className="ff-detail-item span-full">
                <span>Address</span>
                <strong>{detailClient.address || 'Not provided'}</strong>
              </div>
              <div className="ff-detail-item span-full">
                <span>Notes</span>
                <strong>{detailClient.notes || 'No notes added'}</strong>
              </div>
            </div>

            <div className="ff-card" style={{ boxShadow: 'none' }}>
              <div className="ff-card-header" style={{ padding: '12px 14px' }}>
                <div className="ff-card-heading">
                  <h3>Memberships ({detailMemberships.length})</h3>
                </div>
              </div>
              <div className="ff-card-body" style={{ padding: '10px 14px' }}>
                {detailLoading ? (
                  <LoadingState message="Loading memberships..." rows={2} />
                ) : detailMemberships.length === 0 ? (
                  <p className="ff-field-hint" style={{ margin: 0 }}>
                    No memberships assigned yet.
                  </p>
                ) : (
                  <div className="ff-list">
                    {detailMemberships.map((m) => (
                      <div className="ff-list-row" key={m.id}>
                        <div className="ff-list-main">
                          <strong>{m.planName}</strong>
                          <span>
                            {m.startDate} → {m.endDate}
                          </span>
                        </div>
                        <div className="ff-list-right">
                          <StatusBadge status={m.status} />
                          <small>
                            Paid {formatCurrency(m.paidAmount)} /{' '}
                            {formatCurrency(m.totalAmount)}
                          </small>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="ff-card" style={{ boxShadow: 'none' }}>
              <div className="ff-card-header" style={{ padding: '12px 14px' }}>
                <div className="ff-card-heading">
                  <h3>Payment History ({detailPayments.length})</h3>
                </div>
              </div>
              <div className="ff-card-body" style={{ padding: '10px 14px' }}>
                {detailLoading ? (
                  <LoadingState message="Loading payments..." rows={2} />
                ) : detailPayments.length === 0 ? (
                  <p className="ff-field-hint" style={{ margin: 0 }}>
                    No payment records for this client yet.
                  </p>
                ) : (
                  <div className="ff-list">
                    {detailPayments.map((p) => (
                      <div className="ff-list-row" key={p.id}>
                        <div className="ff-list-main">
                          <strong>{formatCurrency(p.amount)}</strong>
                          <span>
                            {p.paymentMethod} ·{' '}
                            {p.paymentDate
                              ? new Date(p.paymentDate).toLocaleDateString('en-IN')
                              : '—'}
                          </span>
                        </div>
                        <StatusBadge status={p.paymentStatus} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={
          confirmState?.type === 'deactivate'
            ? 'Deactivate Client'
            : 'Reactivate Client'
        }
        message={
          confirmState?.type === 'deactivate'
            ? `Are you sure you want to deactivate ${confirmState?.client?.fullName}?`
            : `Are you sure you want to reactivate ${confirmState?.client?.fullName}?`
        }
        confirmLabel={
          confirmState?.type === 'deactivate' ? 'Deactivate' : 'Reactivate'
        }
        tone={confirmState?.type === 'deactivate' ? 'danger' : 'primary'}
        loading={confirming}
        onConfirm={executeStatusAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  )
}

export default ClientsPage
