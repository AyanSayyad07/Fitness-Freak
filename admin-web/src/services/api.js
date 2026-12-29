const API_BASE_URL = 'http://localhost:8081'

function encodeBasicToken(email, password) {
  const bytes = new TextEncoder().encode(`${email}:${password}`)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

async function apiRequest(endpoint, credentials, options = {}) {
  const headers = {
    Accept: 'application/json',
    ...options.headers,
  }

  if (options.body) {
    headers['Content-Type'] = 'application/json'
  }

  if (credentials?.email && credentials?.password) {
    headers.Authorization = `Basic ${encodeBasicToken(
      credentials.email,
      credentials.password
    )}`
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    })
  } catch {
    throw new Error(
      'Unable to reach the server. Please check that the backend is running.'
    )
  }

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

    if (response.status === 401 && (!message || message === 'Unauthorized')) {
      message = 'Invalid email or password, or your session has expired.'
    } else if (response.status === 403 && (!message || message === 'Forbidden')) {
      message = 'You do not have permission to perform this action.'
    }

    const err = new Error(message)
    err.status = response.status
    throw err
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

// Auth & Current User

export function getCurrentUser(credentials) {
  return apiRequest('/api/auth/me', credentials)
}

// Dashboard

export function getDashboardSummary(credentials) {
  return apiRequest('/api/dashboard/summary', credentials)
}

// Reports

export function getReports(credentials, from, to) {
  return apiRequest(`/api/reports?from=${from}&to=${to}`, credentials)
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

export function resendClientInvitation(credentials, clientId) {
  return apiRequest(`/api/clients/${clientId}/resend-invitation`, credentials, {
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

export function resendStaffInvitation(credentials, staffId) {
  return apiRequest(`/api/staff/${staffId}/resend-invitation`, credentials, {
    method: 'POST',
  })
}

export function deactivateStaff(credentials, staffId) {
  return apiRequest(`/api/staff/${staffId}/deactivate`, credentials, {
    method: 'PATCH',
  })
}

export function reactivateStaff(credentials, staffId) {
  return apiRequest(`/api/staff/${staffId}/reactivate`, credentials, {
    method: 'PATCH',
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

export function getClientMemberships(credentials, clientId) {
  return apiRequest(`/api/memberships/client/${clientId}`, credentials)
}

export function cancelMembership(credentials, membershipId) {
  return apiRequest(`/api/memberships/${membershipId}/cancel`, credentials, {
    method: 'POST',
  })
}

// Payments

export function getPayments(credentials) {
  return apiRequest('/api/payments', credentials)
}

export function getPaymentsByMembership(credentials, membershipId) {
  return apiRequest(`/api/payments/membership/${membershipId}`, credentials)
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

export function refundPayment(credentials, paymentId) {
  return apiRequest(`/api/payments/${paymentId}/refund`, credentials, {
    method: 'POST',
  })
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

export function activateYogaBatch(credentials, batchId) {
  return apiRequest(`/api/yoga/batches/${batchId}/activate`, credentials, {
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

export function createYogaBooking(credentials, bookingData) {
  return apiRequest('/api/yoga/bookings', credentials, {
    method: 'POST',
    body: JSON.stringify(bookingData),
  })
}

export function cancelYogaBooking(credentials, bookingId) {
  return apiRequest(`/api/yoga/bookings/${bookingId}/cancel`, credentials, {
    method: 'PATCH',
  })
}

export function attendYogaBooking(credentials, bookingId) {
  return apiRequest(`/api/yoga/bookings/${bookingId}/attend`, credentials, {
    method: 'PATCH',
  })
}

export function noShowYogaBooking(credentials, bookingId) {
  return apiRequest(`/api/yoga/bookings/${bookingId}/no-show`, credentials, {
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

export function createLead(credentials, leadData) {
  return apiRequest('/api/leads', credentials, {
    method: 'POST',
    body: JSON.stringify(leadData),
  })
}

export function updateLeadStatus(leadId, status, credentials) {
  return apiRequest(`/api/leads/${leadId}/status`, credentials, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function updateLeadFollowUp(leadId, followUpData, credentials) {
  return apiRequest(`/api/leads/${leadId}/follow-up`, credentials, {
    method: 'PATCH',
    body: JSON.stringify(followUpData),
  })
}

export function assignLeadToStaff(leadId, staffId, credentials) {
  return apiRequest(`/api/leads/${leadId}/assign`, credentials, {
    method: 'PATCH',
    body: JSON.stringify({ staffId: staffId || null }),
  })
}
