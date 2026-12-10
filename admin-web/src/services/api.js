const API_BASE_URL = 'http://localhost:8081'

export async function apiRequest(endpoint, options = {}) {
  const username = sessionStorage.getItem('username')
  const password = sessionStorage.getItem('password')

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  if (username && password) {
    headers.Authorization = `Basic ${btoa(`${username}:${password}`)}`
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  if (response.status === 401) {
    throw new Error('Invalid login credentials or session expired.')
  }

  if (response.status === 403) {
    throw new Error('You do not have permission to access this resource.')
  }

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`)
  }

  return response.json()
}

export function getDashboardSummary() {
  return apiRequest('/api/dashboard/summary')
}