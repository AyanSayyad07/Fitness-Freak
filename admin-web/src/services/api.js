
const API_BASE_URL = 'http://localhost:8081'

export async function apiRequest(endpoint, credentials, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  if (credentials?.email && credentials?.password) {
    const encodedCredentials = btoa(
      unescape(encodeURIComponent(
        `${credentials.email}:${credentials.password}`
      ))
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
    throw new Error('Your account does not have admin access.')
  }

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`)
  }

  return response.json()
}

export function getDashboardSummary(credentials) {
  return apiRequest('/api/dashboard/summary', credentials)
}
