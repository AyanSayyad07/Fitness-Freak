const pendingCount = payments.filter(
  (payment) => payment.paymentStatus === 'PENDING'
).length