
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

  let response

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    })
  } catch {
    throw new Error(
      'Unable to connect to the server. Please try again.'
    )
  }

  if (!response.ok) {
    let errorMessage = 'Something went wrong. Please try again.'

    try {
      const errorData = await response.json()

      if (errorData.message) {
        errorMessage = errorData.message
      } else if (errorData.status === 401) {
        errorMessage = 'Incorrect email or password.'
      } else if (errorData.status === 403) {
        errorMessage = "You don't have permission to perform this action."
      }
    } catch {
      if (response.status === 401) {
        errorMessage = 'Incorrect email or password.'
      } else if (response.status === 403) {
        errorMessage = "You don't have permission to perform this action."
      }
    }

    throw new Error(errorMessage)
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

// Dashboard

export function getDashboardSummary(credentials) {
  return apiRequest('/api/dashboard/summary', credentials)
}

// Clients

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

export function reactivateClient(credentials, clientId) {
  return apiRequest(`/api/clients/${clientId}/reactivate`, credentials, {
    method: 'POST',
  })
}

// Staff

export function getStaff(credentials) {
  return apiRequest('/api/staff', credentials)
}

export function createStaff(credentials, staffData) {
  return apiRequest('/api/staff', credentials, {
    method: 'POST',
    body: JSON.stringify(staffData),
  })
}

// Account Activation

export function activateAccount(token, newPassword) {
  return apiRequest('/api/auth/activate', null, {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  })
}
