import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getLeads,
  getStaff,
  updateLeadStatus,
  assignLeadToStaff,
} from './services/api'
import {
  CheckCircleIcon,
  EyeIcon,
  LeadsIcon,
  PhoneIcon,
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
  PageHeader,
  Pagination,
  SearchInput,
  StatCard,
  StatusBadge,
} from './components/UI'

const PAGE_SIZE = 10

function LeadsPage({ credentials, onToast }) {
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
  const [selectedLead, setSelectedLead] = useState(null)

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

    return () => {
      active = false
    }
  }, [credentials])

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
    if (!staffId) return

    setAssigningId(leadId)
    setUpdateError('')

    try {
      const updatedLead = await assignLeadToStaff(leadId, staffId, credentials)
      setLeads((current) =>
        current.map((lead) => (lead.id === leadId ? updatedLead : lead))
      )
      if (selectedLead?.id === leadId) {
        setSelectedLead(updatedLead)
      }
      onToast?.('Lead assigned to staff member.', 'success')
    } catch (err) {
      setUpdateError(err.message || 'Unable to assign this lead.')
    } finally {
      setAssigningId(null)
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
          <button
            type="button"
            className="ff-btn ff-btn-secondary"
            onClick={loadLeads}
            disabled={loading}
          >
            <RefreshIcon size={15} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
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
                          onClick={() => setSelectedLead(lead)}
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
              <div className="ff-detail-item span-full">
                <span>Message / Notes</span>
                <strong>{selectedLead.notes || 'No message provided'}</strong>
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
          </>
        )}
      </Drawer>
    </div>
  )
}

export default LeadsPage
