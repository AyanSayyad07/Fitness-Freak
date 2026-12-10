
const API_BASE_URL = 'http://localhost:8081'

export async function apiRequest(endpoint, credentials, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  if (credentials?.email && credentials?.password) {
    const encodedCredentials = btoa(
      unescape(
        encodeURIComponent(
          `${credentials.email}:${credentials.password}`
        )
      )
    )

    headers.Authorization = `Basic ${encodedCredentials}`
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  if (response.status === 401) {
    throw new Error('Invalid email or password.')
  }

  if (response.status === 403) {
    throw new Error('You do not have permission to perform this action.')
  }

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(errorText || `API request failed: ${response.status}`)
  }

  const responseText = await response.text()

  if (!responseText) {
    return null
  }

  try {
    return JSON.parse(responseText)
  } catch {
    return responseText
  }
}

export function getDashboardSummary(credentials) {
  return apiRequest('/api/dashboard/summary', credentials)
}

export function getClients(credentials) {
  return apiRequest('/api/clients', credentials)
}

export function createClient(credentials, clientData) {
  return apiRequest('/api/clients', credentials, {
    method: 'POST',
    body: JSON.stringify(clientData),
  })
}

export function updateClient(credentials, clientId, clientData) {
  return apiRequest(`/api/clients/${clientId}`, credentials, {
    method: 'PUT',
    body: JSON.stringify(clientData),
  })
}

export function deleteClient(credentials, clientId) {
  return apiRequest(`/api/clients/${clientId}`, credentials, {
    method: 'DELETE',
  })
}

export function getStaff(credentials) {
  return apiRequest('/api/staff', credentials)
}

export function createStaff(credentials, staffData) {
  return apiRequest('/api/staff', credentials, {
    method: 'POST',
    body: JSON.stringify(staffData),
  })
}

export function activateAccount(token, newPassword) {
  return apiRequest('/api/auth/activate', null, {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  })
}
