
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
