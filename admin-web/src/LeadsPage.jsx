import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getLeads,
  createLead,
  getStaff,
  updateLeadStatus,
  updateLeadFollowUp,
  assignLeadToStaff,
} from './services/api'
import {
  CheckCircleIcon,
  EyeIcon,
  LeadsIcon,
  PhoneIcon,
  PlusIcon,
  RefreshIcon,
} from './components/Icons'
import {
  AlertBanner,
  Card,
  Drawer,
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

const emptyLeadForm = {
  fullName: '',
  phone: '',
  email: '',
  interestedIn: 'GYM',
  source: 'Walk-in',
  notes: '',
}

function toDatetimeLocal(instantStr) {
  if (!instantStr) return ''
  const date = new Date(instantStr)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function LeadsPage({ credentials, currentUser, onToast }) {
  const isOwner = !currentUser || currentUser.role === 'OWNER'

  const [leads, setLeads] = useState([])
  const [staff, setStaff] = useState([])
  const [canAssign, setCanAssign] = useState(false)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [updatingId, setUpdatingId] = useState(null)
  const [assigningId, setAssigningId] = useState(null)
  const [updateError, setUpdateError] = useState('')

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [leadForm, setLeadForm] = useState(emptyLeadForm)
  const [savingLead, setSavingLead] = useState(false)
  const [formError, setFormError] = useState('')

  const [selectedLead, setSelectedLead] = useState(null)
  const [followUpInput, setFollowUpInput] = useState('')
  const [notesInput, setNotesInput] = useState('')
  const [savingFollowUp, setSavingFollowUp] = useState(false)

  const loadLeads = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await getLeads(credentials)
      setLeads(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Unable to load enquiries.')
    } finally {
      setLoading(false)
    }
  }, [credentials])

  useEffect(() => {
    let active = true
    getLeads(credentials)
      .then((data) => {
        if (!active) return
        setLeads(Array.isArray(data) ? data : [])
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load enquiries.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    if (isOwner) {
      getStaff(credentials)
        .then((data) => {
          if (!active) return
          const activeStaff = Array.isArray(data)
            ? data.filter((member) => member.status === 'ACTIVE')
            : []
          setStaff(activeStaff)
          setCanAssign(true)
        })
        .catch(() => {
          if (!active) return
          setStaff([])
          setCanAssign(false)
        })
    } else {
      setStaff([])
      setCanAssign(false)
    }

    return () => {
      active = false
    }
  }, [credentials, isOwner])

  function openLeadDrawer(lead) {
    setSelectedLead(lead)
    setFollowUpInput(toDatetimeLocal(lead.followUpAt))
    setNotesInput(lead.notes || '')
  }

  async function handleCreateLead(event) {
    event.preventDefault()
    setSavingLead(true)
    setFormError('')

    try {
      const created = await createLead(credentials, {
        fullName: leadForm.fullName.trim(),
        phone: leadForm.phone.trim(),
        email: leadForm.email.trim() || null,
        interestedIn: leadForm.interestedIn,
        source: leadForm.source.trim() || 'Walk-in',
        notes: leadForm.notes.trim() || null,
      })

      setLeads((current) => [created, ...current])
      setShowCreateModal(false)
      setLeadForm(emptyLeadForm)
      onToast?.('Lead added successfully.', 'success')
    } catch (err) {
      setFormError(err.message || 'Unable to add lead.')
    } finally {
      setSavingLead(false)
    }
  }

  async function handleStatusChange(leadId, status) {
    setUpdatingId(leadId)
    setUpdateError('')

    try {
      const updatedLead = await updateLeadStatus(leadId, status, credentials)
      setLeads((current) =>
        current.map((lead) => (lead.id === leadId ? updatedLead : lead))
      )
      if (selectedLead?.id === leadId) {
        setSelectedLead(updatedLead)
      }
      onToast?.('Lead status updated.', 'success')
    } catch (err) {
      setUpdateError(err.message || 'Unable to update lead status.')
    } finally {
      setUpdatingId(null)
    }
  }

  async function handleAssignmentChange(leadId, staffId) {
    setAssigningId(leadId)
    setUpdateError('')

    try {
      const updatedLead = await assignLeadToStaff(
        leadId,
        staffId || null,
        credentials
      )
      setLeads((current) =>
        current.map((lead) => (lead.id === leadId ? updatedLead : lead))
      )
      if (selectedLead?.id === leadId) {
        setSelectedLead(updatedLead)
      }
      onToast?.(
        staffId ? 'Lead assigned to staff member.' : 'Lead unassigned.',
        'success'
      )
    } catch (err) {
      setUpdateError(err.message || 'Unable to assign this lead.')
    } finally {
      setAssigningId(null)
    }
  }

  async function handleSaveFollowUp(event) {
    event.preventDefault()
    if (!selectedLead) return
    setSavingFollowUp(true)
    setUpdateError('')

    try {
      const followUpAt = followUpInput
        ? new Date(followUpInput).toISOString()
        : null
      const updatedLead = await updateLeadFollowUp(
        selectedLead.id,
        { followUpAt, notes: notesInput.trim() || null },
        credentials
      )
      setLeads((current) =>
        current.map((lead) => (lead.id === selectedLead.id ? updatedLead : lead))
      )
      setSelectedLead(updatedLead)
      onToast?.('Follow-up details saved.', 'success')
    } catch (err) {
      setUpdateError(err.message || 'Unable to save follow-up details.')
    } finally {
      setSavingFollowUp(false)
    }
  }

  const counts = useMemo(
    () => ({
      total: leads.length,
      new: leads.filter((lead) => lead.status === 'NEW').length,
      contacted: leads.filter((lead) => lead.status === 'CONTACTED').length,
      followUp: leads.filter((lead) => lead.status === 'FOLLOW_UP').length,
      converted: leads.filter((lead) => lead.status === 'CONVERTED').length,
      lost: leads.filter((lead) => lead.status === 'LOST').length,
    }),
    [leads]
  )

  const filteredLeads = useMemo(() => {
    const term = search.trim().toLowerCase()
    return leads.filter((lead) => {
      const matchesStatus = filter === 'ALL' || lead.status === filter
      const matchesSearch =
        !term ||
        lead.fullName?.toLowerCase().includes(term) ||
        lead.phone?.toLowerCase().includes(term) ||
        lead.email?.toLowerCase().includes(term) ||
        lead.interestedIn?.toLowerCase().includes(term)

      return matchesStatus && matchesSearch
    })
  }, [leads, filter, search])

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

  const paginatedLeads = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredLeads.slice(start, start + PAGE_SIZE)
  }, [filteredLeads, safePage])

  function formatInterest(value) {
    if (!value) return 'Not specified'
    return value.replaceAll('_', ' ')
  }

  return (
    <div className="ff-page-stack">
      <PageHeader
        eyebrow="Customer Relationship"
        title="Leads & Enquiries"
        subtitle="Track, review, assign, and follow up with prospective studio members."
        actions={
          <>
            <button
              type="button"
              className="ff-btn ff-btn-secondary"
              onClick={loadLeads}
              disabled={loading}
            >
              <RefreshIcon size={15} />
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
            <button
              type="button"
              className="ff-btn ff-btn-primary"
              onClick={() => {
                setLeadForm(emptyLeadForm)
                setFormError('')
                setShowCreateModal(true)
              }}
            >
              <PlusIcon size={16} />
              Add Lead
            </button>
          </>
        }
      />

      <section className="ff-stats-grid">
        <StatCard
          featured
          label="Total Enquiries"
          value={counts.total}
          description="All received enquiries"
          icon={<LeadsIcon size={19} />}
          badge={{ text: 'Pipeline' }}
        />
        <StatCard
          label="New Leads"
          value={counts.new}
          description="Awaiting first contact"
          icon={<LeadsIcon size={19} />}
          tone="amber"
          badge={{ text: 'Priority', tone: 'warning' }}
        />
        <StatCard
          label="Contacted"
          value={counts.contacted}
          description="Follow-up started"
          icon={<PhoneIcon size={18} />}
          tone="blue"
          badge={{ text: `${counts.followUp} follow-up`, tone: 'info' }}
        />
        <StatCard
          label="Converted"
          value={counts.converted}
          description="Successfully converted"
          icon={<CheckCircleIcon size={19} />}
          tone="green"
          badge={{ text: 'Won', tone: 'success' }}
        />
      </section>

      <Card
        title="All Enquiries"
        subtitle={`Showing ${filteredLeads.length} of ${leads.length} enquiries · Status changes save automatically`}
      >
        {updateError && (
          <div style={{ marginBottom: '14px' }}>
            <AlertBanner
              type="error"
              message={updateError}
              onDismiss={() => setUpdateError('')}
            />
          </div>
        )}

        <div className="ff-toolbar">
          <div className="ff-toolbar-left">
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value)
                setPage(1)
              }}
              placeholder="Search name, phone, email or interest..."
            />
            <FilterPills
              value={filter}
              onChange={(value) => {
                setFilter(value)
                setPage(1)
              }}
              options={[
                { value: 'ALL', label: 'All', count: counts.total },
                { value: 'NEW', label: 'New', count: counts.new },
                { value: 'CONTACTED', label: 'Contacted', count: counts.contacted },
                { value: 'FOLLOW_UP', label: 'Follow up', count: counts.followUp },
                { value: 'CONVERTED', label: 'Converted', count: counts.converted },
                { value: 'LOST', label: 'Lost', count: counts.lost },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading enquiries..." rows={5} />
        ) : error ? (
          <ErrorState
            title="Couldn't load enquiries"
            message={error}
            onRetry={loadLeads}
          />
        ) : filteredLeads.length === 0 ? (
          <EmptyState
            icon={<LeadsIcon size={22} />}
            title="No enquiries found"
            description="Try changing your search or status filter."
          />
        ) : (
          <>
            <div className="ff-table-wrap">
              <table className="ff-table">
                <thead>
                  <tr>
                    <th>Contact</th>
                    <th>Interest</th>
                    <th>Source</th>
                    <th>Notes</th>
                    <th>Status</th>
                    <th>Update Status</th>
                    <th>{canAssign ? 'Assign Staff' : 'Assigned Staff'}</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedLeads.map((lead) => (
                    <tr key={lead.id}>
                      <td>
                        <div className="ff-cell-primary">
                          <div className="ff-avatar-badge tone-purple">
                            {lead.fullName?.charAt(0).toUpperCase() || '?'}
                          </div>
                          <div>
                            <strong>{lead.fullName}</strong>
                            <span className="ff-cell-sub">
                              <a href={`tel:${lead.phone}`}>{lead.phone}</a>
                              {lead.email ? ` · ${lead.email}` : ''}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <StatusBadge
                          status="NEW"
                          label={formatInterest(lead.interestedIn)}
                        />
                      </td>

                      <td>{lead.source || 'Website'}</td>

                      <td>
                        <div
                          style={{
                            maxWidth: '220px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={lead.notes || 'No message provided'}
                        >
                          {lead.notes || 'No message provided'}
                        </div>
                        {lead.followUpAt && (
                          <span className="ff-cell-sub">
                            Follow-up:{' '}
                            {new Date(lead.followUpAt).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </td>

                      <td>
                        <StatusBadge status={lead.status || 'NEW'} />
                      </td>

                      <td>
                        <select
                          className="ff-select-compact"
                          aria-label={`Update status for ${lead.fullName}`}
                          value={lead.status}
                          disabled={updatingId === lead.id}
                          onChange={(event) =>
                            handleStatusChange(lead.id, event.target.value)
                          }
                        >
                          <option value="NEW">New</option>
                          <option value="CONTACTED">Contacted</option>
                          <option value="FOLLOW_UP">Follow up</option>
                          <option value="CONVERTED">Converted</option>
                          <option value="LOST">Lost</option>
                        </select>
                      </td>

                      <td>
                        {canAssign ? (
                          <select
                            className="ff-select-compact"
                            aria-label={`Assign staff for ${lead.fullName}`}
                            value={lead.assignedStaffId || ''}
                            disabled={assigningId === lead.id}
                            onChange={(event) =>
                              handleAssignmentChange(lead.id, event.target.value)
                            }
                          >
                            <option value="">Unassigned</option>
                            {staff.map((member) => (
                              <option key={member.id} value={member.id}>
                                {member.fullName}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span>{lead.assignedStaffName || 'Not assigned'}</span>
                        )}
                      </td>

                      <td>
                        <button
                          type="button"
                          className="ff-btn ff-btn-ghost ff-btn-sm"
                          onClick={() => openLeadDrawer(lead)}
                        >
                          <EyeIcon size={14} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={safePage}
              totalItems={filteredLeads.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      {/* Add Lead Modal */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        eyebrow="New Enquiry"
        title="Add Walk-in / Phone Lead"
        subtitle="Record a new prospective studio member enquiry."
        size="md"
        busy={savingLead}
      >
        <form onSubmit={handleCreateLead}>
          <div className="ff-form-grid">
            <div className="ff-field">
              <label htmlFor="lead-name">Full Name *</label>
              <input
                id="lead-name"
                className="ff-input"
                value={leadForm.fullName}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, fullName: e.target.value })
                }
                maxLength={150}
                placeholder="Enter full name"
                required
              />
            </div>

            <div className="ff-field">
              <label htmlFor="lead-phone">Phone Number *</label>
              <input
                id="lead-phone"
                className="ff-input"
                type="tel"
                value={leadForm.phone}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, phone: e.target.value })
                }
                pattern="[+]?[0-9]{10,15}"
                title="Enter 10 to 15 digits, optionally starting with +"
                placeholder="10 to 15 digits"
                required
              />
            </div>

            <div className="ff-field">
              <label htmlFor="lead-email">Email Address</label>
              <input
                id="lead-email"
                className="ff-input"
                type="email"
                value={leadForm.email}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, email: e.target.value })
                }
                maxLength={255}
                placeholder="Optional email"
              />
            </div>

            <div className="ff-field">
              <label htmlFor="lead-interest">Interested In *</label>
              <select
                id="lead-interest"
                className="ff-select"
                value={leadForm.interestedIn}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, interestedIn: e.target.value })
                }
                required
              >
                <option value="GYM">Gym & Fitness</option>
                <option value="YOGA">Yoga</option>
                <option value="COMBINED">Combined Gym + Yoga</option>
                <option value="PERSONAL_TRAINING">Personal Training</option>
                <option value="GROUP_FITNESS">Group Fitness</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div className="ff-field span-full">
              <label htmlFor="lead-source">Source</label>
              <input
                id="lead-source"
                className="ff-input"
                value={leadForm.source}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, source: e.target.value })
                }
                maxLength={80}
                placeholder="Walk-in, Phone, Instagram, Referral..."
              />
            </div>

            <div className="ff-field span-full">
              <label htmlFor="lead-notes">Notes</label>
              <textarea
                id="lead-notes"
                className="ff-textarea"
                rows={3}
                maxLength={2000}
                value={leadForm.notes}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, notes: e.target.value })
                }
                placeholder="Enquiry notes or goals..."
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
              onClick={() => setShowCreateModal(false)}
              disabled={savingLead}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="ff-btn ff-btn-primary"
              disabled={savingLead}
            >
              {savingLead ? 'Saving...' : 'Create Lead'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Lead Detail & Follow-up Drawer */}
      <Drawer
        open={Boolean(selectedLead)}
        onClose={() => setSelectedLead(null)}
        eyebrow="ENQUIRY DETAILS"
        title={selectedLead?.fullName || 'Lead Details'}
        subtitle={selectedLead?.phone || ''}
      >
        {selectedLead && (
          <>
            <div className="ff-list-row" style={{ paddingTop: 0 }}>
              <div
                className="ff-avatar-badge tone-purple"
                style={{ width: '46px', height: '46px', fontSize: '17px' }}
              >
                {selectedLead.fullName?.charAt(0).toUpperCase() || '?'}
              </div>
              <div className="ff-list-main">
                <strong>{selectedLead.fullName}</strong>
                <span>{selectedLead.email || 'No email provided'}</span>
              </div>
              <StatusBadge status={selectedLead.status || 'NEW'} />
            </div>

            <div className="ff-detail-grid">
              <div className="ff-detail-item">
                <span>Phone</span>
                <strong>{selectedLead.phone || '—'}</strong>
              </div>
              <div className="ff-detail-item">
                <span>Interest</span>
                <strong>{formatInterest(selectedLead.interestedIn)}</strong>
              </div>
              <div className="ff-detail-item">
                <span>Source</span>
                <strong>{selectedLead.source || 'Website'}</strong>
              </div>
              <div className="ff-detail-item">
                <span>Assigned Staff</span>
                <strong>{selectedLead.assignedStaffName || 'Unassigned'}</strong>
              </div>
            </div>

            <div className="ff-form-grid" style={{ gridTemplateColumns: '1fr' }}>
              <div className="ff-field">
                <label htmlFor="drawer-lead-status">Update Status</label>
                <select
                  id="drawer-lead-status"
                  className="ff-select"
                  value={selectedLead.status}
                  disabled={updatingId === selectedLead.id}
                  onChange={(event) =>
                    handleStatusChange(selectedLead.id, event.target.value)
                  }
                >
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="FOLLOW_UP">Follow up</option>
                  <option value="CONVERTED">Converted</option>
                  <option value="LOST">Lost</option>
                </select>
              </div>

              {canAssign && (
                <div className="ff-field">
                  <label htmlFor="drawer-lead-staff">Assign Staff</label>
                  <select
                    id="drawer-lead-staff"
                    className="ff-select"
                    value={selectedLead.assignedStaffId || ''}
                    disabled={assigningId === selectedLead.id}
                    onChange={(event) =>
                      handleAssignmentChange(selectedLead.id, event.target.value)
                    }
                  >
                    <option value="">Unassigned</option>
                    {staff.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <form
              onSubmit={handleSaveFollowUp}
              className="ff-card"
              style={{ boxShadow: 'none', padding: '16px' }}
            >
              <div className="ff-card-heading" style={{ marginBottom: '12px' }}>
                <h3>Follow-up & Notes</h3>
                <p>Schedule next follow-up time and update notes.</p>
              </div>

              <div className="ff-form-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="ff-field">
                  <label htmlFor="lead-followup-at">Follow-up Date & Time</label>
                  <input
                    id="lead-followup-at"
                    className="ff-input"
                    type="datetime-local"
                    value={followUpInput}
                    onChange={(e) => setFollowUpInput(e.target.value)}
                  />
                </div>

                <div className="ff-field">
                  <label htmlFor="lead-drawer-notes">Notes</label>
                  <textarea
                    id="lead-drawer-notes"
                    className="ff-textarea"
                    rows={3}
                    maxLength={2000}
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                    placeholder="Add call notes or next steps..."
                  />
                </div>
              </div>

              <div className="ff-form-actions" style={{ marginTop: '12px', paddingTop: '12px' }}>
                <button
                  type="submit"
                  className="ff-btn ff-btn-primary ff-btn-sm"
                  disabled={savingFollowUp}
                >
                  {savingFollowUp ? 'Saving...' : 'Save Follow-up'}
                </button>
              </div>
            </form>
          </>
        )}
      </Drawer>
    </div>
  )
}

export default LeadsPage
