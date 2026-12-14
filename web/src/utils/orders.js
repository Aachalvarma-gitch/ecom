// Shared order presentation helpers for the customer area.

export const ORDER_STATUS_BADGE = {
  placed: 'text-bg-secondary',
  confirmed: 'text-bg-info',
  shipped: 'text-bg-primary',
  delivered: 'text-bg-success',
  cancelled: 'text-bg-danger',
}

export const ORDER_STATUSES = ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled']

export const statusLabel = (value) => {
  if (!value) return '-'
  const text = String(value)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export const formatDate = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export const formatDateTime = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
