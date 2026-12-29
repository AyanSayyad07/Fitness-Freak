import { useCallback, useEffect, useMemo, useState } from 'react'
import { getStaff, createStaff } from './services/api'
import {
  CheckCircleIcon,
  PlusIcon,
  RefreshIcon,
  StaffIcon,
} from './components/Icons'
import {
  AlertBanner,
  Card,
  EmptyState,
  ErrorState,
  FilterPills,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  StatCard,
  StatusBadge,
} from './components/UI'

const PAGE_SIZE = 10

function StaffPage({ credentials, onToast }) {
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [page, setPage] = useState(1)

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
  })

  const loadStaff = useCallback(async () => {
    setLoading(true)
    try {
      setError('')
      const data = await getStaff(credentials)
      setStaff(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Unable to load staff.')
    } finally {
      setLoading(false)
    }
  }, [credentials])

  useEffect(() => {
    let active = true
    getStaff(credentials)
      .then((data) => {
        if (!active) return
        setStaff(Array.isArray(data) ? data : [])
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load staff.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [credentials])

  function handleChange(event) {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    })
  }

  function openAddModal() {
    setFormData({ fullName: '', email: '', phone: '' })
    setFormError('')
    setShowForm(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    setError('')
    setSuccess('')

    try {
      await createStaff(credentials, {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
      })

      setFormData({ fullName: '', email: '', phone: '' })
      setShowForm(false)
      const msg = 'Staff account created. An invitation email has been sent.'
      setSuccess(msg)
      onToast?.(msg, 'success')
      await loadStaff()
    } catch (err) {
      setFormError(err.message || 'Unable to create staff account.')
    } finally {
      setSaving(false)
    }
  }

  const activeCount = staff.filter((m) => m.status === 'ACTIVE').length
  const pendingCount = staff.filter((m) => m.status === 'PENDING').length

  const filteredStaff = useMemo(() => {
    const term = search.trim().toLowerCase()
    return staff.filter((member) => {
      const matchesStatus =
        statusFilter === 'ALL' || member.status === statusFilter
      const matchesSearch =
        !term ||
        (member.fullName || '').toLowerCase().includes(term) ||
        (member.email || '').toLowerCase().includes(term) ||
        (member.phone || '').toLowerCase().includes(term)
      return matchesStatus && matchesSearch
    })
  }, [staff, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filteredStaff.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

  const paginatedStaff = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredStaff.slice(start, start + PAGE_SIZE)
  }, [filteredStaff, safePage])

  return (
    <div className="ff-page-stack">
      <PageHeader
        eyebrow="Team & Trainers"
        title="Staff Management"
        subtitle="Manage your studio trainers, staff members, and account invitations."
        actions={
          <>
            <button
              type="button"
              className="ff-btn ff-btn-secondary"
              onClick={loadStaff}
              disabled={loading}
            >
              <RefreshIcon size={15} />
              Refresh
            </button>
            <button
              type="button"
              className="ff-btn ff-btn-primary"
              onClick={openAddModal}
            >
              <PlusIcon size={16} />
              Add Staff
            </button>
          </>
        }
      />

      {error && !loading && staff.length > 0 && (
        <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      )}
      {success && (
        <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />
      )}

      <section className="ff-stats-grid cols-3">
        <StatCard
          featured
          label="Total Staff"
          value={staff.length}
          description="Registered trainers & team"
          icon={<StaffIcon size={19} />}
          badge={{ text: 'Team' }}
        />
        <StatCard
          label="Active Staff"
          value={activeCount}
          description="Activated team accounts"
          icon={<CheckCircleIcon size={19} />}
          tone="green"
          badge={{ text: 'Active', tone: 'success' }}
        />
        <StatCard
          label="Pending Invitations"
          value={pendingCount}
          description="Awaiting account activation"
          icon={<StaffIcon size={19} />}
          tone="amber"
          badge={{ text: 'Invited', tone: 'warning' }}
        />
      </section>

      <Card
        title="All Staff Members"
        subtitle={`Showing ${filteredStaff.length} of ${staff.length} staff accounts`}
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
                { value: 'ALL', label: 'All', count: staff.length },
                { value: 'ACTIVE', label: 'Active', count: activeCount },
                { value: 'PENDING', label: 'Pending', count: pendingCount },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading staff members..." rows={4} />
        ) : error && staff.length === 0 ? (
          <ErrorState
            title="Unable to load staff"
            message={error}
            onRetry={loadStaff}
          />
        ) : filteredStaff.length === 0 ? (
          <EmptyState
            icon={<StaffIcon size={22} />}
            title="No staff members found"
            description="Add your first staff member or adjust your filters."
            action={
              staff.length === 0 && (
                <button
                  type="button"
                  className="ff-btn ff-btn-primary"
                  onClick={openAddModal}
                >
                  <PlusIcon size={15} />
                  Add Staff Member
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
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Joined</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedStaff.map((member) => (
                    <tr key={member.id}>
                      <td>
                        <div className="ff-cell-primary">
                          <div className="ff-avatar-badge">
                            {(member.fullName || 'S').charAt(0).toUpperCase()}
                          </div>
                          <strong>{member.fullName}</strong>
                        </div>
                      </td>
                      <td>{member.email}</td>
                      <td>{member.phone || '—'}</td>
                      <td>
                        <StatusBadge status={member.status} />
                      </td>
                      <td>
                        {member.createdAt
                          ? new Date(member.createdAt).toLocaleDateString('en-IN')
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={safePage}
              totalItems={filteredStaff.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        eyebrow="Team Invitation"
        title="Add New Staff Member"
        subtitle="An activation invitation will be sent to their email address."
        size="sm"
        busy={saving}
      >
        <form onSubmit={handleSubmit}>
          <div className="ff-form-grid" style={{ gridTemplateColumns: '1fr' }}>
            <div className="ff-field">
              <label htmlFor="staff-fullName">Full Name *</label>
              <input
                id="staff-fullName"
                className="ff-input"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="Enter full name"
                maxLength={150}
                required
              />
            </div>

            <div className="ff-field">
              <label htmlFor="staff-email">Email Address *</label>
              <input
                id="staff-email"
                className="ff-input"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter email address"
                maxLength={255}
                required
              />
            </div>

            <div className="ff-field">
              <label htmlFor="staff-phone">Phone Number</label>
              <input
                id="staff-phone"
                className="ff-input"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Enter phone number"
                pattern="[+]?[0-9]{10,15}"
                title="Enter 10 to 15 digits, optionally starting with +"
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
              {saving ? 'Creating...' : 'Create Staff Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default StaffPage
