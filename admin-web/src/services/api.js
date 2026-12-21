
const API_BASE_URL = 'http://localhost:8081'

async function apiRequest(endpoint, credentials, options = {}) {
  const headers = {
    Accept: 'application/json',
    ...options.headers,
  }

  if (options.body) {
    headers['Content-Type'] = 'application/json'
  }

  if (credentials?.email && credentials?.password) {
    headers.Authorization = `Basic ${btoa(
      `${credentials.email}:${credentials.password}`
    )}`
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    const errorText = await response.text()
    let message = errorText || `Request failed (${response.status})`

    try {
      const errorData = JSON.parse(errorText)
      message =
        errorData.message ||
        errorData.error ||
        errorData.detail ||
        message
    } catch {
      // Keep the original response text.
    }

    throw new Error(message)
  }

  if (response.status === 204) {
    return null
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

// Reports

export function getReports(credentials, from, to) {
  return apiRequest(
    `/api/reports?from=${from}&to=${to}`,
    credentials
  )
}

// Account Activation

export function activateAccount(token, password) {
  return apiRequest('/api/auth/activate', null, {
    method: 'POST',
    body: JSON.stringify({
      token,
      newPassword: password,
    }),
  })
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

// Memberships

export function assignMembership(credentials, membershipData) {
  return apiRequest('/api/memberships', credentials, {
    method: 'POST',
    body: JSON.stringify(membershipData),
  })
}

export function getMembershipsByStatus(credentials, status) {
  return apiRequest(`/api/memberships/status/${status}`, credentials)
}

// Payments

export function getPayments(credentials) {
  return apiRequest('/api/payments', credentials)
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

// Yoga Batches

export function getYogaBatches(credentials) {
  return apiRequest('/api/yoga/batches', credentials)
}

export function getActiveYogaBatches(credentials) {
  return apiRequest('/api/yoga/batches/active', credentials)
}

export function createYogaBatch(credentials, batchData) {
  return apiRequest('/api/yoga/batches', credentials, {
    method: 'POST',
    body: JSON.stringify(batchData),
  })
}

export function updateYogaBatch(credentials, batchId, batchData) {
  return apiRequest(`/api/yoga/batches/${batchId}`, credentials, {
    method: 'PUT',
    body: JSON.stringify(batchData),
  })
}

export function deactivateYogaBatch(credentials, batchId) {
  return apiRequest(`/api/yoga/batches/${batchId}/deactivate`, credentials, {
    method: 'PATCH',
  })
}

// Yoga Sessions

export function getYogaSessions(credentials) {
  return apiRequest('/api/yoga/sessions', credentials)
}

export function getYogaSessionsByDate(credentials, date) {
  return apiRequest(`/api/yoga/sessions/date/${date}`, credentials)
}

export function createYogaSession(credentials, sessionData) {
  return apiRequest('/api/yoga/sessions', credentials, {
    method: 'POST',
    body: JSON.stringify(sessionData),
  })
}

export function cancelYogaSession(credentials, sessionId) {
  return apiRequest(`/api/yoga/sessions/${sessionId}/cancel`, credentials, {
    method: 'PATCH',
  })
}

export function completeYogaSession(credentials, sessionId) {
  return apiRequest(`/api/yoga/sessions/${sessionId}/complete`, credentials, {
    method: 'PATCH',
  })
}

// Yoga Bookings

export function getYogaBookings(credentials) {
  return apiRequest('/api/yoga/bookings', credentials)
}

export function cancelYogaBooking(credentials, bookingId) {
  return apiRequest(`/api/yoga/bookings/${bookingId}/cancel`, credentials, {
    method: 'PATCH',
  })
}

// Personal Training

export function getPersonalTrainingBookings(credentials) {
  return apiRequest('/api/personal-training', credentials)
}

export function createPersonalTrainingBooking(credentials, bookingData) {
  return apiRequest('/api/personal-training', credentials, {
    method: 'POST',
    body: JSON.stringify(bookingData),
  })
}

export function cancelPersonalTrainingBooking(credentials, bookingId) {
  return apiRequest(`/api/personal-training/${bookingId}/cancel`, credentials, {
    method: 'PATCH',
  })
}

export function completePersonalTrainingBooking(credentials, bookingId) {
  return apiRequest(`/api/personal-training/${bookingId}/complete`, credentials, {
    method: 'PATCH',
  })
}

export function markPersonalTrainingNoShow(credentials, bookingId) {
  return apiRequest(`/api/personal-training/${bookingId}/no-show`, credentials, {
    method: 'PATCH',
  })
}

// Notifications

export function getNotificationRecipients(credentials) {
  return apiRequest('/api/notifications/recipients', credentials)
}

export function getNotificationHistory(credentials) {
  return apiRequest('/api/notifications/history', credentials)
}

export function sendAnnouncement(credentials, announcementData) {
  return apiRequest('/api/notifications/announcements', credentials, {
    method: 'POST',
    body: JSON.stringify(announcementData),
  })
}

export function markNotificationAsRead(credentials, notificationId) {
  return apiRequest(
    `/api/notifications/${notificationId}/read`,
    credentials,
    {
      method: 'PATCH',
    }
  )
}

// Leads

export function getLeads(credentials) {
  return apiRequest('/api/leads', credentials)
}

// Update lead status
export function updateLeadStatus(leadId, status, credentials) {
  return apiRequest(`/api/leads/${leadId}/status`, credentials, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}
// Assign lead to staff
export function assignLeadToStaff(leadId, staffId, credentials) {
  return apiRequest(`/api/leads/${leadId}/assign`, credentials, {
    method: 'PATCH',
    body: JSON.stringify({ staffId }),
  })
}
