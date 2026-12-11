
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

// Membership Plans

export function getMembershipPlans(credentials) {
  return apiRequest('/api/memberships/plans', credentials)
}

export function getActiveMembershipPlans(credentials) {
  return apiRequest('/api/memberships/plans/active', credentials)
}

export function createMembershipPlan(credentials, planData) {
  return apiRequest('/api/memberships/plans', credentials, {
    method: 'POST',
    body: JSON.stringify(planData),
  })
}

export function updateMembershipPlan(credentials, planId, planData) {
  return apiRequest(`/api/memberships/plans/${planId}`, credentials, {
    method: 'PUT',
    body: JSON.stringify(planData),
  })
}

// Client Memberships

export function assignMembership(credentials, membershipData) {
  return apiRequest('/api/memberships', credentials, {
    method: 'POST',
    body: JSON.stringify(membershipData),
  })
}

export function getClientMemberships(credentials, clientId) {
  return apiRequest(`/api/memberships/client/${clientId}`, credentials)
}

export function getMembershipById(credentials, membershipId) {
  return apiRequest(`/api/memberships/${membershipId}`, credentials)
}

export function getMembershipsByStatus(credentials, status) {
  return apiRequest(`/api/memberships/status/${status}`, credentials)
}

// Payments

export function getPayments(credentials) {
  return apiRequest('/api/payments', credentials)
}

export function getPaymentById(credentials, paymentId) {
  return apiRequest(`/api/payments/${paymentId}`, credentials)
}

export function getPaymentsByMembership(credentials, membershipId) {
  return apiRequest(`/api/payments/membership/${membershipId}`, credentials)
}

export function getPaymentsByStatus(credentials, status) {
  return apiRequest(`/api/payments/status/${status}`, credentials)
}

export function getPaymentsByMethod(credentials, method) {
  return apiRequest(`/api/payments/method/${method}`, credentials)
}

export function recordPayment(credentials, paymentData) {
  return apiRequest('/api/payments', credentials, {
    method: 'POST',
    body: JSON.stringify(paymentData),
  })
}

export function authorizePartialPayment(credentials, membershipId) {
  return apiRequest(
    `/api/payments/membership/${membershipId}/authorize-partial-payment`,
    credentials,
    {
      method: 'POST',
    }
  )
}

// Attendance

export function getAttendance(credentials) {
  return apiRequest('/api/attendance', credentials)
}

export function getActiveAttendance(credentials) {
  return apiRequest('/api/attendance/active', credentials)
}

export function getClientAttendance(credentials, clientId) {
  return apiRequest(`/api/attendance/client/${clientId}`, credentials)
}

export function getAttendanceById(credentials, attendanceId) {
  return apiRequest(`/api/attendance/${attendanceId}`, credentials)
}

export function checkInClient(credentials, clientId, notes = '') {
  return apiRequest(`/api/attendance/check-in/${clientId}`, credentials, {
    method: 'POST',
    body: JSON.stringify({ notes }),
  })
}

export function checkOutClient(credentials, clientId) {
  return apiRequest(`/api/attendance/check-out/${clientId}`, credentials, {
    method: 'POST',
  })
}

// Account Activation

export function activateAccount(token, newPassword) {
  return apiRequest('/api/auth/activate', null, {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  })
}
