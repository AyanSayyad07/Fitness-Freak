import { useEffect, useState } from 'react'
import { getLeads } from './services/api'

function LeadsPage({ credentials }) {
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('ALL')

  async function loadLeads() {
    setLoading(true)
    setError('')

    try {
      const data = await getLeads(credentials)
      setLeads(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Unable to load leads.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLeads()
  }, [credentials])

  const filteredLeads =
    filter === 'ALL'
      ? leads
      : leads.filter((lead) => lead.status === filter)

  const statusClass = (status) =>
    `lead-status lead-status-${(status || '').toLowerCase()}`

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2>Website Enquiries</h2>
          <p>View and manage enquiries submitted through your website.</p>
        </div>

        <button className="primary-button" onClick={loadLeads}>
          Refresh
        </button>
      </div>

      <div className="lead-summary">
        <div className="lead-summary-card">
          <span>Total Leads</span>
          <strong>{leads.length}</strong>
        </div>

        <div className="lead-summary-card">
          <span>New</span>
          <strong>
            {leads.filter((lead) => lead.status === 'NEW').length}
          </strong>
        </div>

        <div className="lead-summary-card">
          <span>Contacted</span>
          <strong>
            {leads.filter((lead) => lead.status === 'CONTACTED').length}
          </strong>
        </div>

        <div className="lead-summary-card">
          <span>Converted</span>
          <strong>
            {leads.filter((lead) => lead.status === 'CONVERTED').length}
          </strong>
        </div>
      </div>

      <div className="panel">
        <div className="lead-toolbar">
          <h3>All Enquiries</h3>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="NEW">New</option>
            <option value="CONTACTED">Contacted</option>
            <option value="FOLLOW_UP">Follow Up</option>
            <option value="CONVERTED">Converted</option>
            <option value="LOST">Lost</option>
          </select>
        </div>

        {loading ? (
          <p className="lead-message">Loading enquiries...</p>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : filteredLeads.length === 0 ? (
          <p className="lead-message">No enquiries found.</p>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Interest</th>
                  <th>Source</th>
                  <th>Message</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td><strong>{lead.fullName}</strong></td>
                    <td>{lead.phone}</td>
                    <td>{lead.interestedIn?.replaceAll('_', ' ') || '-'}</td>
                    <td>{lead.source || '-'}</td>
                    <td>{lead.notes || '-'}</td>
                    <td>
                      <span className={statusClass(lead.status)}>
                        {lead.status?.replaceAll('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default LeadsPage