
import { useEffect, useState } from 'react'
import {
  getClients,
  createClient,
  updateClient,
  deleteClient,
  reactivateClient,
} from './services/api'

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

function ClientsPage({ credentials }) {
  const [clients, setClients] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadClients() {
    setLoading(true)
    setError('')

    try {
      const data = await getClients(credentials)
      setClients(data)
    } catch (err) {
      setError(err.message || 'Unable to load clients.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadClients()
  }, [])

  function openAddForm() {
    setForm(emptyForm)
    setEditingId(null)
    setError('')
    setSuccess('')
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
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  function handleChange(event) {
    const { name, value } = event.target
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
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
        setSuccess('Client updated successfully.')
      } else {
        await createClient(credentials, clientData)
        setSuccess('Client created. An activation invitation will be emailed.')
      }

      setShowForm(false)
      setForm(emptyForm)
      setEditingId(null)
      await loadClients()
    } catch (err) {
      setError(err.message || 'Unable to save client.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeactivate(client) {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate ${client.fullName}?`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await deleteClient(credentials, client.id)
      setSuccess('Client deactivated successfully.')
      await loadClients()
    } catch (err) {
      setError(err.message || 'Unable to deactivate client.')
    }
  }

  async function handleReactivate(client) {
    const confirmed = window.confirm(
      `Are you sure you want to reactivate ${client.fullName}?`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await reactivateClient(credentials, client.id)
      setSuccess('Client reactivated successfully.')
      await loadClients()
    } catch (err) {
      setError(err.message || 'Unable to reactivate client.')
    }
  }

  const filteredClients = clients.filter((client) => {
    const searchText = search.toLowerCase()

    const matchesSearch =
      (client.fullName || '').toLowerCase().includes(searchText) ||
      (client.email || '').toLowerCase().includes(searchText) ||
      (client.phone || '').toLowerCase().includes(searchText)

    const matchesStatus =
      statusFilter === 'ALL' || client.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const activeCount = clients.filter(
    (client) => client.status === 'ACTIVE'
  ).length

  const inactiveCount = clients.filter(
    (client) => client.status === 'INACTIVE'
  ).length

  return (
    <section className="clients-page">
      <div className="clients-toolbar">
        <div>
          <h2>Client Management</h2>
          <p>View and manage your fitness studio clients.</p>
        </div>

        <button className="add-client-button" onClick={openAddForm}>
          + Add Client
        </button>
      </div>

      {error && <div className="clients-error">{error}</div>}
      {success && <div className="clients-success">{success}</div>}

      <div className="clients-search">
        <input
          type="search"
          placeholder="Search by name, email or phone..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <span>{filteredClients.length} clients</span>
      </div>

      <div className="client-status-filters">
        <button
          className={statusFilter === 'ALL' ? 'active' : ''}
          onClick={() => setStatusFilter('ALL')}
        >
          All ({clients.length})
        </button>

        <button
          className={statusFilter === 'ACTIVE' ? 'active' : ''}
          onClick={() => setStatusFilter('ACTIVE')}
        >
          Active ({activeCount})
        </button>

        <button
          className={statusFilter === 'INACTIVE' ? 'active' : ''}
          onClick={() => setStatusFilter('INACTIVE')}
        >
          Inactive ({inactiveCount})
        </button>
      </div>

      <div className="panel clients-table-panel">
        {loading ? (
          <div className="clients-message">Loading clients...</div>
        ) : filteredClients.length === 0 ? (
          <div className="clients-message">
            {search
              ? 'No matching clients found.'
              : statusFilter === 'INACTIVE'
                ? 'No inactive clients found.'
                : statusFilter === 'ACTIVE'
                  ? 'No active clients found.'
                  : 'No clients registered yet.'}
          </div>
        ) : (
          <div className="clients-table-wrapper">
            <table className="clients-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Gender</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredClients.map((client) => (
                  <tr key={client.id}>
                    <td>{client.fullName || '—'}</td>
                    <td>{client.email || '—'}</td>
                    <td>{client.phone || '—'}</td>
                    <td>{client.gender || '—'}</td>

                    <td>
                      <span
                        className={`client-status-badge ${
                          client.status === 'ACTIVE'
                            ? 'status-active'
                            : 'status-inactive'
                        }`}
                      >
                        {client.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td>
                      <div className="client-actions">
                        <button
                          className="edit-client-button"
                          onClick={() => openEditForm(client)}
                        >
                          Edit
                        </button>

                        {client.status === 'ACTIVE' ? (
                          <button
                            className="delete-client-button"
                            onClick={() => handleDeactivate(client)}
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            className="reactivate-client-button"
                            onClick={() => handleReactivate(client)}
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
        )}
      </div>

      {showForm && (
        <div className="client-modal-overlay">
          <form className="client-form" onSubmit={handleSubmit}>
            <div className="client-form-header">
              <div>
                <h2>{editingId ? 'Edit Client' : 'Add New Client'}</h2>
                <p>
                  {editingId
                    ? 'Update client information.'
                    : 'An account activation invitation will be sent by email.'}
                </p>
              </div>

              <button
                type="button"
                className="close-client-form"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <div className="client-form-grid">
              <label>
                Full Name *
                <input
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  maxLength="150"
                  required
                />
              </label>

              <label>
                Email Address *
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  maxLength="255"
                  required
                />
              </label>

              <label>
                Phone Number
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="10 to 15 digits"
                  pattern="[+]?[0-9]{10,15}"
                  title="Enter 10 to 15 digits, optionally starting with +"
                />
              </label>

              <label>
                Date of Birth
                <input
                  type="date"
                  name="dateOfBirth"
                  value={form.dateOfBirth}
                  onChange={handleChange}
                />
              </label>

              <label>
                Gender
                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label>
                Emergency Contact Name
                <input
                  name="emergencyContactName"
                  value={form.emergencyContactName}
                  onChange={handleChange}
                  maxLength="150"
                />
              </label>

              <label>
                Emergency Contact Phone
                <input
                  name="emergencyContactPhone"
                  value={form.emergencyContactPhone}
                  onChange={handleChange}
                  placeholder="10 to 15 digits"
                  pattern="[+]?[0-9]{10,15}"
                  title="Enter 10 to 15 digits, optionally starting with +"
                />
              </label>

              <label className="client-address-field">
                Address
                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  maxLength="500"
                  rows="2"
                />
              </label>

              <label className="client-address-field">
                Notes
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  maxLength="2000"
                  rows="3"
                />
              </label>
            </div>

            {error && <div className="clients-error">{error}</div>}

            <div className="client-form-actions">
              <button
                type="button"
                className="cancel-client-button"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="add-client-button"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Client'
                    : 'Create Client'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}

export default ClientsPage
