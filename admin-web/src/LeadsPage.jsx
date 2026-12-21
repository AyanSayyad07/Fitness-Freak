import { useEffect, useMemo, useState } from 'react'
import {
  getLeads,
  getStaff,
  updateLeadStatus,
  assignLeadToStaff,
} from './services/api'

function LeadsPage({ credentials }) {
  const [leads, setLeads] = useState([])
  const [staff, setStaff] = useState([])
  const [canAssign, setCanAssign] = useState(false)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [assigningId, setAssigningId] = useState(null)
  const [updateError, setUpdateError] = useState('')

  async function loadLeads() {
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
  }

  async function loadAssignableStaff() {
    try {
      const data = await getStaff(credentials)

      const activeStaff = Array.isArray(data)
        ? data.filter((member) => member.status === 'ACTIVE')
        : []

      setStaff(activeStaff)
      setCanAssign(true)
    } catch {
      // STAFF accounts cannot access the OWNER-only staff endpoint.
      setStaff([])
      setCanAssign(false)
    }
  }

  useEffect(() => {
    loadLeads()
    loadAssignableStaff()
  }, [credentials])

  async function handleStatusChange(leadId, status) {
    setUpdatingId(leadId)
    setUpdateError('')

    try {
      const updatedLead = await updateLeadStatus(
        leadId,
        status,
        credentials
      )

      setLeads((current) =>
        current.map((lead) =>
          lead.id === leadId ? updatedLead : lead
        )
      )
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
      const updatedLead = await assignLeadToStaff(
        leadId,
        staffId,
        credentials
      )

      setLeads((current) =>
        current.map((lead) =>
          lead.id === leadId ? updatedLead : lead
        )
      )
    } catch (err) {
      setUpdateError(err.message || 'Unable to assign this lead.')
    } finally {
      setAssigningId(null)
    }
  }

  const counts = useMemo(() => ({
    total: leads.length,
    new: leads.filter((lead) => lead.status === 'NEW').length,
    contacted: leads.filter((lead) => lead.status === 'CONTACTED').length,
    converted: leads.filter((lead) => lead.status === 'CONVERTED').length,
  }), [leads])

  const filteredLeads = leads.filter((lead) => {
    const matchesStatus =
      filter === 'ALL' || lead.status === filter

    const term = search.trim().toLowerCase()
    const matchesSearch =
      !term ||
      lead.fullName?.toLowerCase().includes(term) ||
      lead.phone?.toLowerCase().includes(term) ||
      lead.interestedIn?.toLowerCase().includes(term)

    return matchesStatus && matchesSearch
  })

  function formatInterest(value) {
    if (!value) return 'Not specified'
    return value.replaceAll('_', ' ')
  }

  return (
    <div className="leads-page">
      <div className="leads-heading">
        <div>
          <div className="leads-eyebrow">CUSTOMER RELATIONSHIP</div>
          <h2>Website Enquiries</h2>
          <p>Track, review and follow up with people interested in your studio.</p>
        </div>

        <button
          className="leads-refresh"
          onClick={loadLeads}
          disabled={loading}
        >
          <span>↻</span> {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="leads-metrics">
        <div className="leads-metric">
          <div className="leads-metric-top">
            <span>Total enquiries</span>
            <div className="leads-metric-icon purple">♙</div>
          </div>
          <strong>{counts.total}</strong>
          <small>All website enquiries</small>
        </div>

        <div className="leads-metric">
          <div className="leads-metric-top">
            <span>New leads</span>
            <div className="leads-metric-icon orange">✦</div>
          </div>
          <strong>{counts.new}</strong>
          <small>Awaiting first contact</small>
        </div>

        <div className="leads-metric">
          <div className="leads-metric-top">
            <span>Contacted</span>
            <div className="leads-metric-icon blue">↗</div>
          </div>
          <strong>{counts.contacted}</strong>
          <small>Follow-up started</small>
        </div>

        <div className="leads-metric">
          <div className="leads-metric-top">
            <span>Converted</span>
            <div className="leads-metric-icon green">✓</div>
          </div>
          <strong>{counts.converted}</strong>
          <small>Successfully converted</small>
        </div>
      </div>

      <section className="leads-card">
        <div className="leads-card-heading">
          <div>
            <h3>All enquiries</h3>
            <p>Website submissions received by Fitness Freak</p>
          </div>
          <span className="leads-total-label">
            {filteredLeads.length} records
          </span>
        </div>

        {updateError && (
          <div className="leads-error">
            <p>{updateError}</p>
          </div>
        )}

        <div className="leads-toolbar">
          <div className="leads-search">
            <span>⌕</span>
            <input
              type="search"
              placeholder="Search name, phone or interest..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            className="leads-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="ALL">All statuses</option>
            <option value="NEW">New</option>
            <option value="CONTACTED">Contacted</option>
            <option value="FOLLOW_UP">Follow up</option>
            <option value="CONVERTED">Converted</option>
            <option value="LOST">Lost</option>
          </select>
        </div>

        {loading ? (
          <div className="leads-empty">
            <div className="leads-empty-icon">↻</div>
            <strong>Loading enquiries</strong>
            <p>Please wait while we fetch your leads.</p>
          </div>
        ) : error ? (
          <div className="leads-error">
            <strong>Couldn't load enquiries</strong>
            <p>{error}</p>
            <button onClick={loadLeads}>Try again</button>
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="leads-empty">
            <div className="leads-empty-icon">♙</div>
            <strong>No enquiries found</strong>
            <p>Try changing your search or status filter.</p>
          </div>
        ) : (
          <div className="leads-table-wrap">
            <table className="leads-table">
              <thead>
                <tr>
                  <th>CONTACT</th>
                  <th>INTEREST</th>
                  <th>SOURCE</th>
                  <th>MESSAGE</th>
                  <th>STATUS</th>
                  <th>UPDATE STATUS</th>
                  <th>{canAssign ? 'ASSIGN STAFF' : 'ASSIGNED STAFF'}</th>
                </tr>
              </thead>

              <tbody>
                {filteredLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <div className="leads-contact">
                        <div className="leads-avatar">
                          {lead.fullName?.charAt(0).toUpperCase() || '?'}
                        </div>
                        <div>
                          <strong>{lead.fullName}</strong>
                          <a href={`tel:${lead.phone}`}>{lead.phone}</a>
                          {lead.email && <small>{lead.email}</small>}
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="leads-interest">
                        {formatInterest(lead.interestedIn)}
                      </span>
                    </td>

                    <td>
                      <span className="leads-source">
                        {lead.source || 'Website'}
                      </span>
                    </td>

                    <td>
                      <div className="leads-message">
                        {lead.notes || 'No message provided'}
                      </div>
                    </td>

                    <td>
                      <span className={`leads-status ${(lead.status || 'NEW').toLowerCase()}`}>
                        <span />
                        {(lead.status || 'NEW').replaceAll('_', ' ')}
                      </span>
                    </td>

                    <td>
                      <select
                        className="leads-status-select"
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

                      {updatingId === lead.id && (
                        <small className="leads-updating">Saving...</small>
                      )}
                    </td>

                    <td>
                      {canAssign ? (
                        <>
                          <select
                            className="leads-status-select"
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

                          {assigningId === lead.id && (
                            <small className="leads-updating">Assigning...</small>
                          )}
                        </>
                      ) : (
                        <span>
                          {lead.assignedStaffName || 'Not assigned'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="leads-card-footer">
          <span>Showing {filteredLeads.length} of {leads.length} enquiries</span>
          <span>Status changes save automatically</span>
        </div>
      </section>
    </div>
  )
}

export default LeadsPage