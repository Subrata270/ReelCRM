export function parseNumber(value) {
  const parsed = typeof value === 'string' ? Number(value) : value
  return Number.isFinite(parsed) ? parsed : 0
}

export function calculateBalance(totalAmount, depositAmount) {
  const total = parseNumber(totalAmount)
  const deposit = parseNumber(depositAmount)
  return Math.max(0, total - deposit)
}

export function getPaymentStatus(depositAmount, balanceAmount, currentStatus) {
  const deposit = parseNumber(depositAmount)
  const balance = parseNumber(balanceAmount)

  if (deposit <= 0) {
    return 'Pending'
  }

  if (balance > 0) {
    return 'Partial'
  }

  return 'Paid'
}

export function getDaysOverdue(date) {
  if (!date) return 0
  const today = new Date()
  const target = new Date(date)
  const diff = Math.ceil((today - target) / (1000 * 60 * 60 * 24))
  return diff > 0 ? diff : 0
}

export function isUpcomingShoot(date) {
  if (!date) return false
  const today = new Date()
  const eventDate = new Date(date)
  return eventDate >= today
}

export function isPendingDelivery(pipelineStage, expectedDeliveryDate) {
  if (!pipelineStage || !expectedDeliveryDate) return false
  const eventDate = new Date(expectedDeliveryDate)
  const today = new Date()
  return pipelineStage === 'Editing' && eventDate < today
}

export function isCurrentMonth(date, month, year) {
  if (!date) return false
  const eventDate = new Date(date)
  return eventDate.getMonth() === month && eventDate.getFullYear() === year
}

export function parseClientNotes(notesText) {
  if (!notesText) {
    return { metadata: {}, text: '' }
  }
  const trimmed = notesText.trim()
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed)
      if (parsed.payment_metadata !== undefined) {
        return {
          metadata: parsed.payment_metadata || {},
          text: parsed.client_notes || ''
        }
      }
    } catch (e) {
      // Not valid json or different structure, treat as plain text
    }
  }
  return { metadata: {}, text: notesText }
}

export function serializeClientNotes(text, metadata) {
  return JSON.stringify({
    payment_metadata: metadata || {},
    client_notes: text || ''
  })
}

