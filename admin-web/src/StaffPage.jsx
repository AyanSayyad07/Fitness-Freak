import { useEffect, useState } from 'react'
import { getStaff, createStaff } from './services/api'

function StaffPage({ credentials }) {
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showForm, setShowForm] = useState(false)

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
  })

  async function loadStaff() {
    try {
      setError('')
      const data = await getStaff(credentials)
      setStaff(data || [])
    } catch (err) {
      setError(err.message || 'Unable to load staff.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStaff()
  }, [credentials])

  function handleChange(event) {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await createStaff(credentials, {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
      })

      setFormData({
        fullName: '',
        email: '',
        phone: '',
      })

      setShowForm(false)
      setSuccess('Staff account created. An invitation email has been sent.')

      await loadStaff()
    } catch (err) {
      setError(err.message || 'Unable to create staff account.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="clients-page">
      <div className="clients-header">
        <div>
          <h2>Staff Management</h2>
          <p>Manage your studio staff members and invitations.</p>
        </div>

        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ Add Staff'}
        </button>
      </div>

      {error && <div className="login-error">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      {showForm && (
        <form className="client-form" onSubmit={handleSubmit}>
          <h3>Add New Staff Member</h3>

          <label>Full Name</label>
          <input
            name="fullName"
            value={formData.fullName}
            onChange={handleChange}
            placeholder="Enter full name"
            maxLength={150}
            required
          />

          <label>Email Address</label>
          <input
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Enter email address"
            maxLength={255}
            required
          />

          <label>Phone Number</label>
          <input
            name="phone"
            type="tel"
            value={formData.phone}
            onChange={handleChange}
            placeholder="Enter phone number"
            pattern="[+]?[0-9]{10,15}"
            title="Enter 10 to 15 digits, optionally starting with +"
          />

          <button type="submit" disabled={saving}>
            {saving ? 'Creating...' : 'Create Staff Account'}
          </button>
        </form>
      )}

      <div className="clients-table-container">
        <h3>All Staff Members</h3>

        {loading ? (
          <p>Loading staff...</p>
        ) : staff.length === 0 ? (
          <div className="empty-state">
            <strong>No staff members found</strong>
            <p>Add your first staff member to get started.</p>
          </div>
        ) : (
          <table className="clients-table">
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
              {staff.map((member) => (
                <tr key={member.id}>
                  <td>{member.fullName}</td>
                  <td>{member.email}</td>
                  <td>{member.phone || '-'}</td>
                  <td>
                    <span className={`status-badge ${member.status?.toLowerCase()}`}>
                      {member.status}
                    </span>
                  </td>
                  <td>
                    {member.createdAt
                      ? new Date(member.createdAt).toLocaleDateString()
                      : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  )
}

export default StaffPage